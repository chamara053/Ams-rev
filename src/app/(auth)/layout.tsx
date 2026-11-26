export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="relative min-h-screen flex items-center justify-center p-4">
      <div className="relative z-10 w-full">{children}</div>
    </main>
  );
}
