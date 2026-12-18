import React, { useState } from 'react'
import Sidebar from './components/Sidebar'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import ChatBox from './components/ChatBox'
import Credits from './pages/Credits'
import Community from './pages/Community'
import { assets } from './assets/assets'
import './assets/prism.css'
import Loading from './pages/Loading'
import { useAppContext } from './context/useAppContext'
import Login from './pages/Login'
import { Toaster } from 'react-hot-toast'

const App = () => {

  const { user, loadingUser } = useAppContext()

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { pathname } = useLocation()

  if (pathname === '/loading') return <Loading />

  if (loadingUser) {
    return (
      <div className='bg-gradient-to-b from-[#724598] to-[#665191] flex items-center justify-center h-screen w-screen text-white'>
        <div className='w-10 h-10 rounded-full border-3 border-white border-t-transparent animate-spin' />
      </div>
    )
  }

  return (
    <div className="app-bg min-h-screen text-white transition-colors duration-300 overflow-hidden">
      <Toaster />
      {!isMenuOpen && (
        <button
          type="button"
          className="glass-card absolute top-3 left-3 z-50 flex h-11 w-11 items-center justify-center rounded-2xl md:hidden"
          onClick={() => setIsMenuOpen(true)}
        >
          <img
            src={assets.menu_icon}
            className="ui-icon h-5 w-5 opacity-85"
          />
        </button>
      )}

      {user ? (
        <div className="flex h-screen w-screen">
          <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
          <Routes>
            <Route path="/" element={<ChatBox />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="/community" element={<Community />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      ) : (
        <div className="flex items-center justify-center h-screen w-screen">
          <Login />
        </div>
      )}
    </div>
  )
}

export default App
