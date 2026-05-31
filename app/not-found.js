import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center text-paper">
      <p className="text-7xl font-extrabold text-blood-gradient">404</p>
      <h1 className="mt-4 text-2xl font-bold">Link não encontrado</h1>
      <p className="mt-2 max-w-sm text-sm text-paper/50">
        Esta linha editorial não existe, foi removida ou ainda não está
        publicada.
      </p>
    </div>
  );
}
