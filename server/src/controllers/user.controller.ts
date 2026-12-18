import type { Request, Response } from "express";
import * as userService from "../services/user.service.js";
import * as addressService from "../services/address.service.js";

// PATCH /api/users/me  { name, phone }
export async function updateProfile(req: Request, res: Response) {
  const user = await userService.updateProfile(req.user!.id, req.body);
  res.json({ user });
}

// PATCH /api/users/me/password  { currentPassword, newPassword }
export async function changePassword(req: Request, res: Response) {
  await userService.changePassword(req.user!.id, req.body);
  res.json({ message: "Password changed." });
}

// ---- Addresses: /api/users/me/addresses ----

export async function listAddresses(req: Request, res: Response) {
  res.json({ addresses: await addressService.listAddresses(req.user!.id) });
}

export async function createAddress(req: Request, res: Response) {
  const address = await addressService.createAddress(req.user!.id, req.body);
  res.status(201).json({ address });
}

export async function updateAddress(req: Request<{ id: string }>, res: Response) {
  const address = await addressService.updateAddress(req.user!.id, req.params.id, req.body);
  res.json({ address });
}

export async function setDefaultAddress(req: Request<{ id: string }>, res: Response) {
  await addressService.setDefaultAddress(req.user!.id, req.params.id);
  res.json({ message: "Default address updated." });
}

export async function deleteAddress(req: Request<{ id: string }>, res: Response) {
  await addressService.deleteAddress(req.user!.id, req.params.id);
  res.status(204).end();
}
