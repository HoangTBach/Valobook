"use client";
import { useSyncExternalStore } from "react";
import { storage } from "@/utils/storage";

// Trạng thái hiển thị tài khoản mẫu trên thiết bị, không dùng để phân quyền.
const signedOut = storage("valobook:profile:signed-out");
export function useProfile() {
  const active =
    useSyncExternalStore(signedOut.subscribe, signedOut.read, () => null) !==
    "1";
  return {
    active,
    signOut: () => signedOut.write("1"),
    signIn: () => signedOut.write("0"),
  };
}
