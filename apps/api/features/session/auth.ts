import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../../../../packages/contracts/types.js';
export const requireRoles = (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({error:{code:'UNAUTHENTICATED', message:'Sign in to continue.'}});
  if (!roles.includes(user.role)) return res.status(403).json({error:{code:'FORBIDDEN',message:'This account cannot access this workspace.'}});
  next();
};
export const requireAssignedCanteen = (req:Request,res:Response,next:NextFunction) => {
  if (req.session.user?.canteenId !== 'main-canteen') return res.status(403).json({error:{code:'WRONG_CANTEEN',message:'This account is assigned to a different canteen.'}});
  next();
};
