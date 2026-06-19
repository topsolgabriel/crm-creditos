import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY

/**
 * Solicita permissão de notificação, registra SW e armazena FCM token no perfil.
 * Silencioso se VITE_FIREBASE_VAPID_KEY não estiver configurada.
 */
export async function registrarPushNotificacoes(uid) {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return null
  if (!VAPID_KEY) return null

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return null

    const reg = await navigator.serviceWorker.register('/sw.js')

    const { getMessaging, getToken } = await import('firebase/messaging')
    const { default: firebaseApp } = await import('../firebase/config')
    const messaging = getMessaging(firebaseApp)

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: reg,
    })

    if (token && uid) {
      await updateDoc(doc(db, 'users', uid), { fcmToken: token })
    }

    return token
  } catch (err) {
    console.warn('Push não disponível:', err.message)
    return null
  }
}

/**
 * Dispara uma notificação local (sem servidor) para itens vencidos.
 * Chamado na abertura do app se a permissão já foi concedida.
 */
export function notificarVencidosLocal(leads) {
  if (!('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  const hoje = new Date().toISOString().slice(0, 10)
  const vencidos = leads.filter((l) => l.dataProximaAcao && l.dataProximaAcao <= hoje)
  if (!vencidos.length) return

  const nomes = vencidos.slice(0, 3).map((l) => l.nome).join(', ')
  const sufixo = vencidos.length > 3 ? ` e mais ${vencidos.length - 3}` : ''

  new Notification(`CRM — ${vencidos.length} ação(ões) vencida(s)`, {
    body: nomes + sufixo,
    icon: '/favicon.ico',
    tag: 'crm-vencidos',
    renotify: false,
  })
}
