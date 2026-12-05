import {portal,portalNames} from '../../app/portal';
import {useState} from 'react';
import type {Role} from '../../shared/types';
import {post,type User} from '../../lib/api';
export function SignIn({preview,onLogin}:{preview:boolean;onLogin:(u:User)=>void}){
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function login(data:unknown){
    setError('');setBusy(true);
    try{const response=await post<{user:User}>('/session/login',data);onLogin(response.user);}
    catch(e){setError(e instanceof Error?e.message:'Sign-in failed.');}
    finally{setBusy(false);}
  }
  function demo(role:Role){
    const key='campus-demo-id';
    const id=sessionStorage.getItem(key) ?? crypto.randomUUID().slice(0,8);
    sessionStorage.setItem(key,id);
    void login({email:role+'-'+id+'@demo.local',role});
  }
  return <main className={'entry sign-in-'+portal}><section className="entry-copy"><span className="wordmark">{portalNames[portal]}</span><p className="eyebrow">MAIN CANTEEN</p><h1>{({student:'Lunch on your time.',kitchen:'Kitchen dispatch',admin:'Service control'})[portal]}</h1><p>{({student:'Choose your lunch and reserve a pickup window. Pay when you collect.',kitchen:'Prepare incoming orders and verify each pickup.',admin:'Manage stock and available pickup capacity.'})[portal]}</p></section>
    <section className="panel entry-form"><h2>{({student:'Customer sign-in',kitchen:'Kitchen staff sign-in',admin:'Administrator sign-in'})[portal]}</h2>
    {preview?<><p className="muted">Local demo with sample data.</p><button disabled={busy} className="button primary" onClick={()=>demo(portal)}>{({student:'Browse the menu',kitchen:'Open kitchen board',admin:'Manage service'})[portal]}</button></>:
    <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void login({email:f.get('email'),password:f.get('password')});}}>
      <label>Campus email<input name="email" type="email" required autoComplete="username"/></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password"/></label>
      <button className="button primary" disabled={busy}>Sign in</button>
    </form>}{error&&<p role="alert">{error}</p>}</section></main>;
}
