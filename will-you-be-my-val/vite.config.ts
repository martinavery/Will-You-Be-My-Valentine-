import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
// Tailwind v4 uses the official Vite plugin (added for global Tailwind support).
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // Keep React first; add Tailwind plugin so utility classes compile.
  plugins: [react(), tailwindcss()],
})
