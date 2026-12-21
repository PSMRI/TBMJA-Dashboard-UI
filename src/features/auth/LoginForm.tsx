"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loginWithCredentials } from "@/store/slices/authSlice";

export function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const session = useAppSelector((state) => state.auth.session);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // A session resumed from the cookie (e.g. after a refresh) skips the form.
  useEffect(() => { if (session) router.replace("/overview"); }, [session, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const result = await dispatch(loginWithCredentials({ username, password }));
    if (loginWithCredentials.fulfilled.match(result)) router.push("/overview");
  }

  return (
    <Card className="w-full max-w-sm p-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--header-gradient-from)] to-[var(--header-gradient-to)] font-mono text-sm font-semibold text-white">
          TB
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Intelligent TB Portal</p>
          <p className="text-xs text-ink-3">TB elimination cascade</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Username
          <Input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Password
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        <Button type="submit" loading={status === "loading"} className="mt-2 w-full">
          Log in
        </Button>

        {error && <p role="alert" className="text-center text-xs text-bad">{error}</p>}
      </form>
    </Card>
  );
}
