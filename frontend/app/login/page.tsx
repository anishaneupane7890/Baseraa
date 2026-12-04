"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleLogin = (e: any) => {
    e.preventDefault();
    if (!email || !password) {
      alert("Please enter email and password!");
      return;
    }
    // Save login - so Home page knows you are logged in
    localStorage.setItem("baseraa_user", email);
    alert(`Welcome back! ${email} ❤️`);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#EFF6FF] flex items-center justify-center px-4">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <Link href="/" className="text-3xl font-bold text-[#0A1A6B]">Baseraa</Link>
        <h1 className="text-2xl font-bold mt-4 text-[#0A1A6B]">Welcome Back!</h1>
        <p className="text-gray-500 mt-1">Login to your Baseraa account</p>

        <form onSubmit={handleLogin} className="flex flex-col gap-4 mt-6">
          <input
            type="email"
            placeholder="Email - e.g. ram@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border rounded-lg px-4 py-3 outline-none focus:border-[#0A1A6B]"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border rounded-lg px-4 py-3 outline-none focus:border-[#0A1A6B]"
          />
          <button className="bg-[#0A1A6B] text-white py-3 rounded-lg font-bold">
            Login
          </button>
        </form>

        <p className="text-center mt-4 text-gray-600">
          Don't have account?{" "}
          <Link href="/signup" className="text-[#0A1A6B] font-bold underline">
            Sign Up
          </Link>
        </p>
        <p className="text-center mt-2">
          <Link href="/" className="text-gray-400 text-sm underline">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}