import axios from "axios"
import Chat from "../models/Chat.js"
import User from "../models/User.js"
import imagekit from "../configs/imageKit.js"

const GEMINI_BASE_URL = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const parseJsonSafely = (value) => {
    try {
        return JSON.parse(value)
    } catch {
        return null
    }
}

const normalizeGeminiPayload = (payload) => Array.isArray(payload) ? payload[0] : payload

const createGeminiError = (status, payload, fallbackMessage) => {
    const normalizedPayload = normalizeGeminiPayload(payload)
    const message =
        normalizedPayload?.error?.message ||
        normalizedPayload?.message ||
        fallbackMessage ||
        `Gemini request failed with status ${status}`

    const error = new Error(message)
    error.status = status
    error.payload = normalizedPayload
    return error
}

const createGeminiChatCompletion = async (messages) => {
    if (!process.env.GEMINI_API_KEY) {
        throw createGeminiError(500, null, "GEMINI_API_KEY is missing on the server")
    }

    const response = await fetch(`${GEMINI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.GEMINI_API_KEY}`,
        },
        body: JSON.stringify({
            model: GEMINI_MODEL,
            messages,
        }),
    })

    const rawBody = await response.text()
    const payload = parseJsonSafely(rawBody)

    if (!response.ok) {
        throw createGeminiError(response.status, payload, rawBody)
    }

    const completion = normalizeGeminiPayload(payload)
    if (!completion?.choices?.[0]?.message) {
        throw createGeminiError(502, completion, "Gemini returned an unexpected response shape")
    }

    return completion
}

const reserveCredits = async (userId, cost) => {
    return User.findOneAndUpdate(
        { _id: userId, credits: { $gte: cost } },
        { $inc: { credits: -cost } },
        { new: true }
    )
}

const refundCredits = async (userId, cost) => {
    await User.updateOne({ _id: userId }, { $inc: { credits: cost } })
}

// Text-based AI chat message controller
export const textMessageController = async (req, res) => {
    const userId = req.user._id
    const TEXT_COST = 1
    let creditsReserved = false

    try {
        const { chatId, prompt } = req.body
        const cleanPrompt = typeof prompt === "string" ? prompt.trim() : ""
        if (!chatId || !cleanPrompt) {
            return res.json({ success: false, message: "chatId and prompt are required" })
        }

        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) {
            return res.json({ success: false, message: "Chat not found" })
        }

        const reservedUser = await reserveCredits(userId, TEXT_COST)
        if (!reservedUser) {
            return res.json({ success: false, message: "You don't have enough credits to use this feature" })
        }
        creditsReserved = true

        chat.messages.push({ role: "user", content: cleanPrompt, timestamp: Date.now(), isImage: false })

        // Build conversation history for context, limit to last 10 messages to reduce token usage
        const MAX_CONTEXT_MESSAGES = 10;
        const conversationHistory = chat.messages
            .filter(m => !m.isImage)
            .slice(-MAX_CONTEXT_MESSAGES)
            .map(m => ({ role: m.role, content: m.content }))

        const { choices } = await createGeminiChatCompletion(conversationHistory)

        const reply = { ...choices[0].message, timestamp: Date.now(), isImage: false }
        chat.messages.push(reply)
        await chat.save()

        res.json({ success: true, reply, credits: reservedUser.credits })
    } catch (error) {
        if (creditsReserved) {
            await refundCredits(userId, TEXT_COST).catch(() => {})
        }
        res.json({ success: false, message: error.message })
    }
}

// Image Generation Message Controller
export const imageMessageController = async (req, res) => {
    const userId = req.user._id;
    const IMAGE_COST = 2;
    let creditsReserved = false;

    try {
        if (!imagekit || !process.env.IMAGEKIT_URL_ENDPOINT) {
            return res.status(503).json({ success: false, message: "Image generation is not configured on the server" })
        }

        const { prompt, chatId, isPublished } = req.body
        const cleanPrompt = typeof prompt === "string" ? prompt.trim() : ""
        if (!chatId || !cleanPrompt) {
            return res.json({ success: false, message: "chatId and prompt are required" })
        }

        // Find chat
        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) {
            return res.json({ success: false, message: "Chat not found" })
        }

        const reservedUser = await reserveCredits(userId, IMAGE_COST)
        if (!reservedUser) {
            return res.json({ success: false, message: "You don't have enough credits to use this feature" })
        }
        creditsReserved = true

        // push user message
        chat.messages.push({
            role: "user",
            content: cleanPrompt, timestamp: Date.now(), isImage: false
        });

        // Encode the prompt
        const encodedPrompt = encodeURIComponent(cleanPrompt)

        // construct Imgkit AI generation URL
        const endpoint = process.env.IMAGEKIT_URL_ENDPOINT.replace(/\/+$/, "")
        const generatedImageUrl = `${endpoint}/ik-genimg-prompt-${encodedPrompt}/Jarvis/${Date.now()}.png?tr=w-800,h-800`;

        // Trigger generation by fetching from Imgkit
        const aiImageResponse = await axios.get(generatedImageUrl, { responseType: "arraybuffer" })

        // convert to Base64
        const base64Image = `data:image/png;base64,${Buffer.from(aiImageResponse.data, "binary").toString('base64')}`;

        // upload to imagkit media library
        const uploadResponse = await imagekit.upload({
            file: base64Image,
            fileName: `${Date.now()}.png`,
            folder: "Jarvis"
        })

        const reply = { role: 'assistant', content: uploadResponse.url, timestamp: Date.now(), isImage: true, isPublished: Boolean(isPublished) }
        chat.messages.push(reply)
        await chat.save()

        res.json({ success: true, reply, credits: reservedUser.credits })
    } catch (error) {
        if (creditsReserved) {
            await refundCredits(userId, IMAGE_COST).catch(() => {})
        }
        res.json({ success: false, message: error.message });
    }
}

// Persist local Python agent interactions to chat history (no AI credit charge)
export const saveAgentMessageController = async (req, res) => {
    try {
        const userId = req.user._id
        const { chatId, prompt, reply } = req.body
        const cleanPrompt = typeof prompt === "string" ? prompt.trim() : ""
        const cleanReply = typeof reply === "string" ? reply.trim() : ""

        if (!chatId || !cleanPrompt || !cleanReply) {
            return res.json({ success: false, message: "chatId, prompt, and reply are required" })
        }

        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) {
            return res.json({ success: false, message: "Chat not found" })
        }

        const now = Date.now()
        chat.messages.push(
            { role: "user", content: cleanPrompt, timestamp: now, isImage: false },
            { role: "assistant", content: cleanReply, timestamp: now, isImage: false }
        )
        await chat.save()

        res.json({ success: true })
    } catch (error) {
        res.json({ success: false, message: error.message })
    }
}
