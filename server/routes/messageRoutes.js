import express from 'express'
import { protect } from '../middlewares/auth.js'
import { imageMessageController, saveAgentMessageController, textMessageController } from '../controllers/messageController.js'

const messageRouter = express.Router()

messageRouter.post('/text', protect, textMessageController)
messageRouter.post('/image', protect, imageMessageController)
messageRouter.post('/agent', protect, saveAgentMessageController)

export default messageRouter