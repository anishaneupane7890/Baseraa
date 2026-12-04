"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function DetailsContent() {
  const searchParams = useSearchParams();
  const clickedId = String(searchParams.get("id") || "");

  const properties = [
    { id: 1, title: "Modern Apartment", location: "Itahari, Nepal", price: "NPR 45,000 / month", type: "Apartment", beds: 2, baths: 2, area: "950 sqft", desc: "Modern apartment in the heart of Itahari. Close to market, school and hospital." },
    { id: 2, title: "Traditional Family Home", location: "Pokhara, Nepal", price: "NPR 2.5 Cr", type: "House", beds: 4, baths: 3, area: "2500 sqft", desc: "Beautiful traditional family home in Pokhara with mountain view." },
    { id: 3, title: "Mountain View Villa", location: "Lalitpur, Nepal", price: "NPR 3.2 Cr", type: "Villa", beds: 5, baths: 4, area: "3200 sqft", desc: "Luxury villa in Lalitpur with amazing mountain view." },
    { id: 4, title: "Family House in Biratnagar", location: "Biratnagar, Nepal", price: "NPR 1.2 Cr", type: "House", beds: 3, baths: 2, area: "1800 sqft", desc: "Family house in Biratnagar, close to main road." },
    { id: 5, title: "Land in Itahari", location: "Itahari, Nepal", price: "NPR 85 Lakh", type: "Land", beds: 0, baths: 0, area: "10 Dhur", desc: "Prime land in Itahari, Sunsari. East-facing, blacktopped road touched." },
    { id: 6, title: "Cozy Apartment in Biratnagar", location: "Biratnagar, Nepal", price: "NPR 35,000 / month", type: "Apartment", beds: 2, baths: 1, area: "850 sqft", desc: "Cozy apartment in Biratnagar for small family or students." },
  ];

  const p = properties.find((item) => String(item.id) === clickedId);

  if (!p) {
    return (
      <div className="text-center py-20 px-4">
        <h1 className="text-2xl font-bold">Property not found 😔</h1>
        <p className="mt-2 bg-yellow-100 p-3 rounded">DEBUG: You clicked ID = "{clickedId}"</p>
        <div className="flex flex-col gap-2 max-w-xs mx-auto mt-4">
          {properties.map((item) => (
            <Link key={item.id} href={`/property?id=${item.id}`} className="bg-[#0A1A6B] text-white py-2 rounded">{item.title} - ID {item.id}</Link>
          ))}
        </div>
        <br />
        <Link href="/" className="text-[#0A1A6B] underline">Go Back Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EFF6FF]">
      <nav className="bg-white shadow flex justify-between items-center px-6 py-4">
        <Link href="/" className="text-3xl font-bold text-[#0A1A6B]">Baseraa</Link>
        <Link href="/" className="bg-[#0A1A6B] text-white px-5 py-2 rounded-md font-semibold">← Back to Home</Link>
      </nav>
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="h-64 bg-[#D6EAF8] flex items-center justify-center text-8xl relative">
            <span className="absolute top-4 left-4 bg-[#A8CDEA] text-[#0A1A6B] text-sm px-4 py-1 rounded-full font-semibold">{p.type}</span>
            🏠
          </div>
          <div className="p-6">
            <h1 className="text-3xl font-bold text-[#0A1A6B]">{p.title}</h1>
            <p className="text-[#4A90D9] mt-1">📍 {p.location} • {p.area}</p>
            <p className="text-2xl font-bold text-[#0A1A6B] mt-3">{p.price}</p>
            <div className="flex gap-4 mt-4">
              <span className="bg-[#EFF6FF] px-4 py-2 rounded-lg font-semibold">🛏️ {p.beds} Beds</span>
              <span className="bg-[#EFF6FF] px-4 py-2 rounded-lg font-semibold">🛁 {p.baths} Baths</span>
              <span className="bg-[#EFF6FF] px-4 py-2 rounded-lg font-semibold">📐 {p.area}</span>
            </div>
            <h3 className="font-bold text-xl mt-6 text-[#0A1A6B]">About this property</h3>
            <p className="mt-2 text-gray-700 leading-relaxed">{p.desc}</p>
            <div className="flex gap-3 mt-8">
              <button onClick={() => alert(`Contact owner for ${p.title}!`)} className="flex-1 bg-[#0A1A6B] text-white py-3 rounded-lg font-bold">Contact Owner</button>
              <button onClick={() => alert("Saved to favourites! ❤️")} className="flex-1 border-2 border-[#0A1A6B] text-[#0A1A6B] py-3 rounded-lg font-bold">❤️ Save</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PropertyDetails() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
      <DetailsContent />
    </Suspense>
  );
}