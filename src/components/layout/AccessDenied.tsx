/** Shown in place of a page the signed-in user's role does not include. */
export function AccessDenied() {
  return (
    <div role="alert" className="rounded-lg border border-line bg-white p-6 text-center">
      <div className="text-[15px] font-semibold text-ink">You don’t have access to this page</div>
      <p className="mt-1 text-[13px] text-ink-3">Your role does not include it. Choose another tab, or ask an administrator if you need it.</p>
    </div>
  );
}
