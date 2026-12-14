'use client';

import {safeReturnPath} from '../../lib/security/navigation.mjs';
import { FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import { Mail } from 'lucide-react';
import { createClient } from '../../lib/supabase/client';
import './login.css';
import FeedbackCarousel from './FeedbackCarousel';

export default function Login() {
  const s = createClient();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>('login');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reset') === '1') {
      setMode('reset');
      setShowForm(true);
      s.auth.getSession().then(({data}) => {
        if (!data.session) setMsg('Abra o link de recuperação enviado ao seu e-mail para definir uma nova senha.');
      });
    }
  }, []);

  const openForm = (nextMode: 'login' | 'signup' | 'forgot' = 'login') => {
    setMode(nextMode);
    setShowForm(true);
    setMsg('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      if (mode === 'reset') {
        const {data:{session}} = await s.auth.getSession();
        if (!session) {
          setMsg('O link de recuperação expirou ou não foi validado. Solicite outro e-mail.');
          return;
        }
        const {error} = await s.auth.updateUser({password});
        if (error) throw error;
        setPassword('');
        setMode('login');
        setMsg('Senha atualizada. Entre com sua nova senha.');
      } else if (mode === 'forgot') {
        const { error } = await s.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + '/auth/callback?next=' + encodeURIComponent('/login?reset=1'),
        });
        if (error) throw error;
        setMsg('Enviamos as instruções para o seu e-mail.');
      } else if (mode === 'signup') {
        const { data, error } = await s.auth.signUp({
          email, password, options: { emailRedirectTo: location.origin + '/auth/callback?next=' + encodeURIComponent('/space'), data: { full_name: name } },
        });
        if (error) throw error;
        if (data.session) { window.location.replace(returnPath()); return; }
        setMsg('Conta criada! Confira seu e-mail e clique no link de confirmação da NOZA para ativar seu acesso.');
      } else {
        const { error } = await s.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.replace(returnPath());
      }
    } catch (x: any) {
      const m = String(x?.message || '');
      if (m.includes('User already registered') || m.includes('user_already_exists')) {
        setMsg('Este e-mail já possui uma conta. Faça login ou recupere sua senha.');
      } else if (m.includes('Invalid login credentials')) {
        setMsg('E-mail ou senha incorretos. Confira os dados ou recupere sua senha.');
      } else {
        setMsg('Não foi possível concluir sua solicitação. Confira os dados e tente novamente.');
      }
    } finally {
      setBusy(false);
    }
  };

  const returnPath=()=>{const path=new URLSearchParams(location.search).get('next')||'/';return safeReturnPath(path)};
  const google = async () => {
    await s.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + '/auth/callback?next='+encodeURIComponent(returnPath()) },
    });
  };

  return (
    <main className="auth">
      <header className="auth-brand">
        <Image src="/noza-logo-original.png" alt="NOZA" width={150} height={44} priority />
      </header>

      <FeedbackCarousel />

      <section className="auth-card" aria-label="Acesso à NOZA">
        <div className="card-logo">
          <Image src="/noza-logo-original.png" alt="NOZA" width={128} height={38} priority />
        </div>

        {!showForm ? (
          <>
            <div className="auth-copy">
              <h2>Bem-vindo!</h2>
              <p>Aqui a sua jornada é evolutiva.</p>
            </div>

            <button className="primary" type="button" onClick={() => openForm('login')}>
              Fazer Login <span className="button-arrow">→</span>
            </button>

            <div className="or"><i /><span>ou</span><i /></div>

            <button className="google" type="button" onClick={google}>
              <span className="google-mark">G</span>
              Continuar com Google
            </button>

            <button className="email-entry" type="button" onClick={() => openForm('login')}>
              <span className="email-icon"><Mail aria-hidden="true"/></span>
              Entrar com e-mail
            </button>

            <button className="forgot-direct" type="button" onClick={() => openForm('forgot')}>
              Esqueceu sua senha?
            </button>
          </>
        ) : (
          <>
            <div className="auth-copy">
              <h2>{mode === 'reset' ? 'Defina sua nova senha.' : mode === 'forgot' ? 'Recupere seu acesso.' : mode === 'signup' ? 'Criar acesso.' : 'Entrar na NOZA.'}</h2>
              <p>Aqui a sua jornada é evolutiva.</p>
            </div>

            <form onSubmit={submit}>
              {mode === 'signup' && (
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome e sobrenome" autoComplete="name" required />
              )}
              {mode !== 'reset' && <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" autoComplete="email" required /> }
              {mode !== 'forgot' && (
                <div className="password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Senha"
                    minLength={6}
                    autoComplete={mode === 'signup' || mode === 'reset' ? 'new-password' : 'current-password'}
                    required
                  />
                  <button type="button" className="password-eye" onClick={() => setShowPassword((v) => !v)}>
                    {showPassword ? '◉' : '◎'}
                  </button>
                </div>
              )}
              <button className="primary" disabled={busy}>
                {busy ? 'Aguarde...' : mode === 'signup' ? 'Criar minha conta' : mode === 'forgot' ? 'Enviar instruções' : mode === 'reset' ? 'Salvar nova senha' : 'Entrar na NOZA'}
                {!busy && mode === 'login' && <span className="button-arrow">→</span>}
              </button>
            </form>

            {msg && <div className="auth-msg">{msg}</div>}
            <div className="auth-links">
              {mode === 'login' && (
                <>
                  <button onClick={() => openForm('forgot')}>Esqueci minha senha</button>
                  <button onClick={() => openForm('signup')}>Criar minha conta</button>
                </>
              )}
              {mode !== 'login' && <button onClick={() => setShowForm(false)}>Voltar</button>}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
