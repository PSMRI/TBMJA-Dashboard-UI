"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { login, loginWithCredentials } from "@/store/slices/authSlice";
import { USE_API_AUTH } from "@/lib/programme/config";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DEMO_USERNAME_BY_USER_ID } from "@/lib/api/authApi";

export function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);
  const error = useAppSelector((state) => state.auth.error);
  const session = useAppSelector((state) => state.auth.session);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // A session resumed from the cookie (e.g. after a refresh) skips the form.
  useEffect(() => { if (USE_API_AUTH && session) router.replace("/overview"); }, [session, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (USE_API_AUTH) {
      const result = await dispatch(loginWithCredentials({ username, password }));
      if (loginWithCredentials.fulfilled.match(result)) router.push("/overview");
      return;
    }
    await dispatch(login(username));
    router.push("/overview");
  }

  function fillDemoAccount(usernameToFill: string) {
    setUsername(usernameToFill);
    setPassword(DEMO_PASSWORD);
  }

  return (
    <Card className="w-full max-w-sm p-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--header-gradient-from)] to-[var(--header-gradient-to)] font-mono text-sm font-semibold text-white">
          TB
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">TBMJA Admin Dashboard</p>
          <p className="text-xs text-ink-3">TB elimination cascade</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Username
          <Input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={USE_API_AUTH ? undefined : "e.g. district.admin"}
            required
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Password
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={USE_API_AUTH ? undefined : DEMO_PASSWORD}
            required
          />
        </label>

        <Button type="submit" loading={status === "loading"} className="mt-2 w-full">
          Log in
        </Button>

        {USE_API_AUTH && error && <p role="alert" className="text-center text-xs text-bad">{error}</p>}

        {!USE_API_AUTH && (
          <p className="text-center text-[11px] text-ink-3">
            Demo build — OTP and real authentication are a backend integration, not yet wired.
          </p>
        )}
      </form>

      {!USE_API_AUTH && <details className="mt-5 rounded-md border border-line-soft bg-base px-3 py-2 text-[11px] text-ink-2">
        <summary className="cursor-pointer select-none font-medium text-ink">
          Demo accounts — password: {DEMO_PASSWORD}
        </summary>
        <ul className="mt-2 space-y-1 font-mono">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.userId}>
              <button
                type="button"
                onClick={() => fillDemoAccount(DEMO_USERNAME_BY_USER_ID[account.userId])}
                className="text-left hover:underline"
              >
                {DEMO_USERNAME_BY_USER_ID[account.userId]} — {account.scopeLabel}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-ink-3">
          Click a row to fill the form. Password isn&apos;t actually checked in this demo — any other username logs in as District Admin.
        </p>
      </details>}
    </Card>
  );
}
