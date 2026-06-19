import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)   // { uid, nome, email, role, ativo }
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUsuario(null)
        setCarregando(false)
        return
      }
      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid))
        if (snap.exists()) {
          const dados = snap.data()
          if (!dados.ativo) {
            await signOut(auth)
            setUsuario(null)
          } else {
            setUsuario({ uid: firebaseUser.uid, ...dados })
          }
        } else {
          console.error('Documento do usuário não encontrado no Firestore. UID:', firebaseUser.uid)
          setUsuario(null)
        }
      } catch (err) {
        console.error('Erro ao ler perfil do Firestore:', err.code, err.message)
        setUsuario(null)
      }
      setCarregando(false)
    })
    return unsub
  }, [])

  async function login(email, senha) {
    await signInWithEmailAndPassword(auth, email, senha)
  }

  async function logout() {
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}

/** Retorna true se o usuário logado é admin */
export function useIsAdmin() {
  const { usuario } = useAuth()
  return usuario?.role === 'admin'
}
