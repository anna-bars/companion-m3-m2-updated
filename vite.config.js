import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import protectRiv from './plugins/protectRiv.js'

export default defineConfig({
  plugins: [protectRiv(), react()],
})
