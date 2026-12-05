import {portalNames} from '../app/portal';
import type { User } from '../lib/api';
import { icon } from '../lib/format';
export function BrandHeader({user,onExit}:{user:User;onExit:()=>void}){
  return <header className="topbar"><div className="brand-line"><span className="brand-mark">{icon('restaurant')}</span><div><strong>{portalNames[user.role]}</strong><span className="muted small">Main Canteen</span></div></div><div className="header-actions"><span className="identity">{user.name} · {user.role}</span><button className="sign-out" onClick={onExit}>Sign out</button></div></header>;
}
