import "./globals.css";


const poppins = { variable: "" };

export const metadata = {
  title: "bwdesign. — Linhas Editoriais",
  description: "Plataforma de linhas editoriais da bwdesign.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={poppins.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
