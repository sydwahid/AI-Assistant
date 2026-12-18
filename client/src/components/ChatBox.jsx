import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useAppContext } from '../context/useAppContext'
import { useAgentContext } from '../context/useAgentContext'
import { assets } from '../assets/assets'
import Message from './Message'
import toast from 'react-hot-toast'

const ChatBox = () => {
  const containerRef = useRef(null)

  const { agentConnected, lastResult, lastError, checkNLPIntent, executeIntent } = useAgentContext()
  const { selectedChat, user, axios, token, setUser, setChats } = useAppContext()

  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  const [prompt, setPrompt] = useState('')
  const [mode, setMode] = useState('text')
  const [isPublished, setIsPublished] = useState(false)
  const [micMode, setMicMode] = useState('OFF') // OFF, PASSIVE, AWAKE
  const micModeRef = useRef('OFF')
  const recognitionRef = useRef(null)
  const sleepTimerRef = useRef(null)
  const pendingAgentCmdRef = useRef(null)

  // Keep latest values in refs so SpeechRecognition callbacks never use stale closures
  const stateRef = useRef({
    user,
    selectedChat,
    token,
    mode,
    isPublished,
    axios,
    setUser,
    setChats,
    checkNLPIntent,
    executeIntent,
  })

  useEffect(() => {
    stateRef.current = {
      user,
      selectedChat,
      token,
      mode,
      isPublished,
      axios,
      setUser,
      setChats,
      checkNLPIntent,
      executeIntent,
    }
  }, [user, selectedChat, token, mode, isPublished, axios, setUser, setChats, checkNLPIntent, executeIntent])

  const updateMicMode = useCallback((nextMode) => {
    setMicMode(nextMode)
    micModeRef.current = nextMode
  }, [])

  const resetSleepTimer = useCallback(() => {
    updateMicMode('AWAKE')
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current)

    // Auto-revert mic back to passive background monitor after 30 seconds of silence
    sleepTimerRef.current = setTimeout(() => {
      updateMicMode('PASSIVE')
      toast('Mic returned to passive background state.')
    }, 30000)
  }, [updateMicMode])

  const processPrompt = useCallback(async (rawText, { restorePromptOnFailure = false } = {}) => {
    const cleanPrompt = rawText.trim()
    if (!cleanPrompt) return

    const current = stateRef.current
    if (!current.user) {
      toast('Login to send message')
      return
    }
    if (!current.selectedChat) {
      toast.error('No chat selected')
      return
    }

    const activeChatId = current.selectedChat._id
    const activeMode = current.mode
    const activePublished = current.isPublished
    const activeToken = current.token
    const activeUser = current.user

    setLoading(true)
    const intentResult = await current.checkNLPIntent(cleanPrompt)

    if (intentResult && intentResult.match) {
      let confirmPassword = ''
      if (intentResult.dangerous) {
        const entered = window.prompt(`"${intentResult.intent}" is dangerous.\nEnter password to confirm:`)
        if (entered === null) {
          toast('Command cancelled')
          setLoading(false)
          return
        }
        confirmPassword = entered
      }

      setPrompt('')
      const userMsg = { role: 'user', content: cleanPrompt, timestamp: Date.now(), isImage: false }
      setMessages(prev => [...prev, userMsg])
      pendingAgentCmdRef.current = { chatId: activeChatId, prompt: cleanPrompt }

      const started = current.executeIntent(intentResult, activeUser.name, confirmPassword)
      if (!started) {
        pendingAgentCmdRef.current = null
        setLoading(false)
      }
      return
    }

    try {
      setPrompt('')
      const userMsg = { role: 'user', content: cleanPrompt, timestamp: Date.now(), isImage: false }
      setMessages(prev => [...prev, userMsg])

      const { data } = await current.axios.post(
        `/api/message/${activeMode}`,
        { chatId: activeChatId, prompt: cleanPrompt, isPublished: activePublished },
        { headers: { Authorization: activeToken } }
      )

      if (data.success) {
        setMessages(prev => [...prev, data.reply])
        current.setChats(prev =>
          prev.map(chat =>
            chat._id === activeChatId
              ? { ...chat, messages: [...chat.messages, userMsg, data.reply], updatedAt: new Date().toISOString() }
              : chat
          )
        )
        current.setUser(prev => {
          if (!prev) return prev
          if (typeof data.credits === 'number') {
            return { ...prev, credits: data.credits }
          }
          const delta = activeMode === 'image' ? 2 : 1
          return { ...prev, credits: Math.max(0, prev.credits - delta) }
        })
      } else {
        toast.error(data.message)
        if (restorePromptOnFailure) setPrompt(cleanPrompt)
      }
    } catch (error) {
      toast.error(error.message)
      if (restorePromptOnFailure) setPrompt(cleanPrompt)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    const invokeCommandSilently = (commandText) => {
      try {
        recognition.abort()
      } catch {
        // Ignore abort errors when recognition already stopped
      }
      setPrompt('')
      processPrompt(commandText)
    }

    recognition.onresult = (event) => {
      let finalTrans = ''
      let interimTrans = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalTrans += event.results[i][0].transcript.toLowerCase()
        else interimTrans += event.results[i][0].transcript.toLowerCase()
      }
      const currentText = finalTrans + interimTrans

      if (micModeRef.current === 'PASSIVE') {
        if (/(hey jarvis|jarvis|\bhey\b)/i.test(currentText)) {
          resetSleepTimer()
          const parts = currentText.split(/(?:hey jarvis|jarvis|\bhey\b)/i)
          let command = parts[parts.length - 1].trim()
          command = command.replace(/^[^a-zA-Z0-9]+/, '')
          setPrompt(command)

          if (finalTrans && command) {
            invokeCommandSilently(command)
          }
        }
      } else if (micModeRef.current === 'AWAKE') {
        const parts = currentText.split(/(?:hey jarvis|jarvis|\bhey\b)/i)
        let command = parts[parts.length - 1].trim()
        command = command.replace(/^[^a-zA-Z0-9]+/, '')
        setPrompt(command)

        if (finalTrans && command) {
          resetSleepTimer()
          invokeCommandSilently(command)
        }
      }
    }

    recognition.onerror = (event) => {
      console.error('Speech error:', event.error)
      if (event.error === 'not-allowed') {
        updateMicMode('OFF')
      }
    }

    recognition.onend = () => {
      if (micModeRef.current !== 'OFF') {
        setTimeout(() => {
          if (micModeRef.current !== 'OFF') {
            try {
              recognition.start()
            } catch {
              // Ignore start errors if already active
            }
          }
        }, 100)
      }
    }

    return () => {
      micModeRef.current = 'OFF'
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current)
      try {
        recognition.stop()
      } catch {
        // Ignore stop errors during unmount
      }
    }
  }, [processPrompt, resetSleepTimer, updateMicMode])

  const toggleListening = (e) => {
    e.preventDefault()
    if (!recognitionRef.current) return toast.error("Browser doesn't support mic.")

    if (micModeRef.current === 'OFF') {
      updateMicMode('PASSIVE')
      try {
        recognitionRef.current.start()
      } catch {
        // Ignore if SpeechRecognition is already running
      }
    } else {
      updateMicMode('OFF')
      recognitionRef.current.stop()
    }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    await processPrompt(prompt, { restorePromptOnFailure: true })
  }

  useEffect(() => {
    if (selectedChat) {
      setMessages(selectedChat.messages)
    }
  }, [selectedChat])

  // Show agent results in chat when they arrive and persist command pairs to DB
  useEffect(() => {
    if (!lastResult) return

    const pending = pendingAgentCmdRef.current
    pendingAgentCmdRef.current = null
    setLoading(false)

    const assistantMsg = {
      role: 'assistant',
      content: lastResult.text,
      timestamp: Date.now(),
      isImage: false,
    }
    const activeChatId = stateRef.current.selectedChat?._id
    if (!pending || pending.chatId === activeChatId) {
      setMessages(prev => [...prev, assistantMsg])
    }

    if (pending && token) {
      axios
        .post(
          '/api/message/agent',
          { chatId: pending.chatId, prompt: pending.prompt, reply: lastResult.text },
          { headers: { Authorization: token } }
        )
        .then(({ data }) => {
          if (data.success) {
            setChats(prev =>
              prev.map(chat =>
                chat._id === pending.chatId
                  ? {
                      ...chat,
                      messages: [
                        ...chat.messages,
                        { role: 'user', content: pending.prompt, timestamp: assistantMsg.timestamp, isImage: false },
                        assistantMsg,
                      ],
                      updatedAt: new Date().toISOString(),
                    }
                  : chat
              )
            )
          }
        })
        .catch(() => {})
    }
  }, [lastResult, axios, token, setChats])

  useEffect(() => {
    if (!lastError) return
    pendingAgentCmdRef.current = null
    setLoading(false)
  }, [lastError])

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [messages])

  const chatTitle = selectedChat?.messages?.[0]?.content
    ? selectedChat.messages[0].content.slice(0, 42)
    : selectedChat?.name || 'New Session'

  return (
    <div className="flex-1 h-screen max-md:pt-14 md:h-full p-2 sm:p-3 md:p-4 lg:p-6">
      <section className="robot-console flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] sm:rounded-[2rem]">
        <div className="flex items-center justify-between gap-4 border-b robot-divider px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.35em] glass-text-muted">{mode === 'image' ? 'Image Console' : 'Text Console'}</p>
            <h1 className="mt-1 truncate text-lg font-medium glass-text sm:text-2xl">{chatTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="robot-badge">
              {agentConnected ? 'Agent Online' : 'Agent Offline'}
            </span>
            <div className="robot-badge">
              {micMode === 'OFF' ? 'Text Mode' : micMode === 'PASSIVE' ? 'Wake Listening' : 'Live Listening'}
            </div>
          </div>
        </div>

        <div ref={containerRef} className="robot-scroll flex-1 px-3 py-3 sm:px-5 sm:py-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 sm:py-20">
              <div className="glass-card rounded-[1.75rem] p-6 sm:p-8 text-center max-w-lg">
                <p className="text-[11px] uppercase tracking-[0.38em] glass-text-muted">Ready</p>
                <h2 className="mt-3 text-2xl font-light glass-text sm:text-3xl">What can I help you with?</h2>
                <p className="mt-3 text-sm glass-text-muted">
                  Ask for code help, generate ideas, or use voice mode to speak directly to Jarvis.
                </p>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <Message key={index} message={message} />
          ))}

          {loading && (
            <div className="loader flex items-center gap-1.5 px-2 py-3">
              <div className="w-1.5 h-1.5 rounded-full glass-text-muted animate-bounce" style={{ background: 'currentColor' }}></div>
              <div className="w-1.5 h-1.5 rounded-full glass-text-muted animate-bounce" style={{ background: 'currentColor' }}></div>
              <div className="w-1.5 h-1.5 rounded-full glass-text-muted animate-bounce" style={{ background: 'currentColor' }}></div>
            </div>
          )}
        </div>

        <div className="border-t robot-divider p-2 sm:p-4">
          {mode === 'image' && (
            <label className='mb-3 inline-flex items-center gap-2 rounded-full border robot-divider px-4 py-2 text-sm glass-text-muted'>
              <p className='text-xs uppercase tracking-[0.28em]'>Publish image to community</p>
              <input type='checkbox' className='cursor-pointer accent-cyan-400' checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
            </label>
          )}

          <form onSubmit={onSubmit} className='glass-input rounded-[1.6rem] p-2.5 pl-3 sm:p-3 sm:pl-4 flex items-center gap-2 sm:gap-3'>
            <select onChange={(e) => setMode(e.target.value)} value={mode} className="min-w-[72px] sm:min-w-[88px] text-sm outline-none bg-transparent glass-text">
              <option className='bg-slate-950 text-white' value="text">Text</option>
              <option className='bg-slate-950 text-white' value="image">Image</option>
            </select>
            <input
              onChange={(e) => setPrompt(e.target.value)}
              value={prompt}
              type='text'
              placeholder={micMode !== 'OFF' ? 'Listening...' : 'Send a message to Jarvis...'}
              className='flex-1 min-w-0 text-sm outline-none bg-transparent glass-text placeholder:opacity-90'
              required
            />

            <button
              type="button"
              onClick={toggleListening}
              disabled={loading}
              className={`robot-control-btn flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95 ${micMode === 'OFF'
                ? 'glass-text-muted hover:text-cyan-300'
                : micMode === 'PASSIVE'
                  ? 'border-cyan-400/35 text-cyan-300 animate-[pulse_2s_ease-in-out_infinite] shadow-[0_0_20px_rgba(56,189,248,0.2)]'
                  : 'border-cyan-300/45 text-cyan-200 animate-pulse shadow-[0_0_28px_rgba(103,232,249,0.28)]'
                }`}
              title="Dictate message"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" /></svg>
            </button>

            <button disabled={loading} type="submit" className="robot-send-btn h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full flex items-center justify-center">
              <img src={loading ? assets.stop_icon : assets.send_icon} alt="" className="ui-icon-on-accent h-4 w-4 sm:h-4.5 sm:w-4.5 opacity-95" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default ChatBox
