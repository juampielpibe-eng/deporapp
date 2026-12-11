import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'El Depor',
    short_name: 'El Depor',
    description: 'Gestión del equipo de fútbol amateur',
    start_url: '/',
    display: 'standalone',
    background_color: '#06182F',
    theme_color: '#06182F',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
