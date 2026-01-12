import jwt from "jsonwebtoken";
import { JWTPayload } from "../middleware/auth";

export const generateToken = (payload: JWTPayload): string => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined");
  }

  const expiresIn: string = process.env.JWT_EXPIRES_IN || "7d";
  const secret: string = process.env.JWT_SECRET;

  return jwt.sign(payload, secret, {
    expiresIn,
  } as jwt.SignOptions);
};

