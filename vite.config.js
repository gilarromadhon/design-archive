import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' agar hasil build bisa dibuka dari subfolder / hosting statis mana pun
export default defineConfig({
  base: './',
  plugins: [react()],
})
