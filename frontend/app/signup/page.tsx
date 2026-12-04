"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleSignup = (e: any) => {
    e.preventDefault();
    if (!name || !email || !password) {
      alert("Please fill all fields!");
      return;
    }
    if (password.length < 6) {
      alert("Password must be at least 6 characters!");
      return;
    }
    // Save user
    localStorage.setItem("baseraa_user", email);
    localStorage.setItem("baseraa_name", name);
    alert(`Welcome to Baseraa, ${name}! ❤️ Account created!`);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#EFF6FF] flex items-center justify-center px-4">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <Link href="/" className="text-3xl font-bold text-[#0A1A6B]">Baseraa</Link>
        <h1 className="text-2xl font-bold mt-4 text-[#0A1A6B]">Create Account</h1>
        <p className="text-gray-500 mt-1">Join Baseraa to find your dream home</p>

        <form onSubmit={handleSignup} className="flex flex-col gap-4 mt-6">
          <input
            type="text"
            placeholder="Full Name - e.g. Ram Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border rounded-lg px-4 py-3 outline-none focus:border-[#0A1A6B]"
          />
          <input
            type="email"
            placeholder="Email - e.g. ram@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border rounded-lg px-4 py-3 outline-none focus:border-[#0A1A6B]"
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border rounded-lg px-4 py-3 outline-none focus:border-[#0A1A6B]"
          />
          <button className="bg-[#0A1A6B] text-white py-3 rounded-lg font-bold">
            Sign Up
          </button>
        </form>

        <p className="text-center mt-4 text-gray-600">
          Already have account?{" "}
          <Link href="/login" className="text-[#0A1A6B] font-bold underline">
            Login
          </Link>
        </p>
        <p className="text-center mt-2">
          <Link href="/" className="text-gray-400 text-sm underline">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}