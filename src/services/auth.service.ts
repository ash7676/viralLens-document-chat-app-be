import { prisma } from "../lib/prisma.js";
// @ts-expect-error bcrypt typings are not installed in this project.
import bcrypt from "bcrypt";

interface AuthCredentials {
  email: string;
  password: string;
}

export const signUpUser = async ({ email, password }: AuthCredentials) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });
  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }
  //PASSWORD HASHING
  const passwordHash = await bcrypt.hash(password, 12);

  //creating user
  const user = await prisma.user.create({
    data: { email, passwordHash },
    select: {
      id: true,
      email: true,
      createdAt: true,
    },
  });
  return user;
};

export const signInUser = async ({ email, password }: AuthCredentials) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
};

export const getUserById = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      createdAt: true,
    },
  });
};
