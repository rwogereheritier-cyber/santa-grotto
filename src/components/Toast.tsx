import { Check, WifiOff } from "lucide-react";

export interface ToastMessage {
  id: number;
  kind: "success" | "error";
  text: string;
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-8 z-50">
      {toast && (
        <div
          key={toast.id}
          className={`toast absolute left-1/2 flex max-w-[calc(100vw-48px)] items-center gap-2.5 rounded-full px-6 py-4 text-base font-medium text-white ${
            toast.kind === "success" ? "bg-holly" : "bg-grotto-red"
          }`}
        >
          {toast.kind === "success" ? (
            <Check size={20} strokeWidth={2} />
          ) : (
            <WifiOff size={20} strokeWidth={2} />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
