import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth, type RegisterInput } from '../auth'
import { Button, ErrorText, Field, Icon, Input, Modal, Segmented, Select, Sketch, useToast } from './ui'

const roleLabel = {
  morador: 'Morador',
  adotante: 'Adotante',
  prestador: 'Prestador',
  gestor: 'Gestor da prefeitura',
  admin: 'Admin',
} as const

type Props = { open: boolean; onOpenChange: (open: boolean) => void }
type Mode = 'login' | 'cadastro'

// Entrar e criar conta numa folha; logado, vira um menu com nome, papel e sair
export function AuthPanel({ open, onOpenChange }: Props) {
  const { user, login, register, logout } = useAuth()
  const toast = useToast()
  const [mode, setMode] = useState<Mode>('login')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <UserMenu name={user.name} role={roleLabel[user.role]} onLogout={() => { logout(); toast('Você saiu da conta', 'info') }} />

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email'))
    const password = String(f.get('password'))
    setBusy(true)
    setError(null)
    try {
      if (mode === 'login') await login(email, password)
      else await register({ name: String(f.get('name')), email, password, role: f.get('role') as RegisterInput['role'] })
      onOpenChange(false)
      toast(mode === 'login' ? 'Você entrou' : 'Conta criada, bem-vindo')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const cadastro = mode === 'cadastro'

  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => onOpenChange(true)}>Entrar</Button>
      <Modal open={open} onClose={() => onOpenChange(false)} title={cadastro ? 'Criar conta' : 'Entrar'}>
        {/* canto vazio da folha: um ramo a lápis */}
        <Sketch name="ramo" className="absolute top-3 right-16 h-14 opacity-70" />
        <Segmented
          label="Entrar ou criar conta"
          size="sm"
          value={mode}
          onChange={(m) => { setMode(m); setError(null) }}
          options={[{ value: 'login', label: 'Já tenho conta' }, { value: 'cadastro', label: 'Sou novo aqui' }]}
        />
        <form key={mode} onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
          {cadastro && (
            <Field label="Nome">
              <Input name="name" required minLength={2} autoComplete="name" />
            </Field>
          )}
          <Field label="Email">
            <Input name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Senha" hint={cadastro ? 'Pelo menos 8 caracteres.' : undefined}>
            <Input name="password" type="password" required minLength={cadastro ? 8 : 1} autoComplete={cadastro ? 'new-password' : 'current-password'} />
          </Field>
          {cadastro && (
            <Field label="Você é">
              <Select name="role" defaultValue="morador">
                <option value="morador">Morador, quero reportar</option>
                <option value="adotante">Quero adotar um espaço</option>
                <option value="prestador">Prestador de serviço</option>
              </Select>
            </Field>
          )}
          {error && <ErrorText>{error}</ErrorText>}
          <Button type="submit" size="lg" block loading={busy} className="mt-1">{cadastro ? 'Criar conta' : 'Entrar'}</Button>
        </form>
      </Modal>
    </>
  )
}

function UserMenu({ name, role, onLogout }: { name: string; role: string; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Fecha ao clicar fora ou com Esc
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('pointerdown', onDown)
    addEventListener('keydown', onKey)
    return () => { removeEventListener('pointerdown', onDown); removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-9 items-center gap-2 rounded-full bg-white pr-3 pl-1 text-[14px] font-medium transition-colors hover:bg-paper-2">
        <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-ink-1 text-[12px] text-white">{name.charAt(0).toUpperCase()}</span>
        <span className="max-w-[12ch] truncate">{name.split(' ')[0]}</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className="absolute top-11 right-0 z-50 flex w-64 animate-rise flex-col gap-4 rounded-card bg-white p-5 shadow-float">
          <div className="flex flex-col gap-1">
            <p className="text-[20px] leading-tight font-medium tracking-[-0.02em]">{name}</p>
            <p className="eyebrow">{role}</p>
          </div>
          <Button variant="secondary" size="sm" icon="logout" className="self-start bg-paper hover:bg-paper-2" onClick={onLogout}>Sair da conta</Button>
        </div>
      )}
    </div>
  )
}
