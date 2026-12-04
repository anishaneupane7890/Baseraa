"use client";
import { useState } from "react";
import Link from "next/link";

export default function Home() {
  const [searchText, setSearchText] = useState("");
  const [propertyType, setPropertyType] = useState("All Types");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [appliedType, setAppliedType] = useState("All Types");

  const properties = [
    { id: 1, title: "Modern Apartment", location: "Itahari, Nepal", price: "NPR 45,000 / month", type: "Apartment" },
    { id: 2, title: "Traditional Family Home", location: "Pokhara, Nepal", price: "NPR 2.5 Cr", type: "House" },
    { id: 3, title: "Mountain View Villa", location: "Lalitpur, Nepal", price: "NPR 3.2 Cr", type: "Villa" },
    { id: 4, title: "Family House in Biratnagar", location: "Biratnagar, Nepal", price: "NPR 1.2 Cr", type: "House" },
    { id: 5, title: "Land in Itahari", location: "Itahari, Nepal", price: "NPR 85 Lakh", type: "Land" },
    { id: 6, title: "Cozy Apartment in Biratnagar", location: "Biratnagar, Nepal", price: "NPR 35,000 / month", type: "Apartment" },
  ];

  // This runs ONLY when you click Search button
  const handleSearch = () => {
    setAppliedSearch(searchText);
    setAppliedType(propertyType);
  };

  const filtered = properties.filter((p) => {
    const text = appliedSearch.toLowerCase();
    const matchSearch = p.title.toLowerCase().includes(text) || p.location.toLowerCase().includes(text) || p.type.toLowerCase().includes(text);
    const matchType = appliedType === "All Types" || p.type === appliedType;
    return matchSearch && matchType;
  });

  return (
    <div className="min-h-screen bg-[#EFF6FF]">
      <nav className="bg-white shadow flex justify-between items-center px-6 py-4">
        <h1 className="text-3xl font-bold text-[#0A1A6B]">Baseraa</h1>
        <div className="hidden md:flex gap-6 font-semibold text-[#0A1A6B]">
          <Link href="/">Home</Link><Link href="/">Properties</Link><a href="#">About</a><a href="#">Contact</a>
        </div>
        <Link href="/login" className="bg-[#0A1A6B] text-white px-5 py-2 rounded-md font-semibold">Login</Link>
      </nav>

      <div className="bg-[#1E3A5F] text-white text-center py-14 px-4">
        <h2 className="text-4xl font-bold">Find Your Baseraa in Nepal</h2>
        <p className="mt-3 text-[#A8CDEA]">Discover apartments, houses, and land for sale and rent across Nepal — trusted, secure, and easy</p>

        <div className="bg-white rounded-lg p-2 mt-8 max-w-3xl mx-auto flex flex-col md:flex-row gap-2">
          <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search by location, property type, or keyword..." className="flex-1 px-3 py-2 outline-none text-black rounded" />
          
          {/* THIS DROPDOWN NOW WORKS */}



































          0
          <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="border rounded px-3 py-2 text-black cursor-pointer">



































            0
            <option>All Types</option>
            <option>Apartment</option>
            <option>House</option>
            <option>Villa</option>
            <option>Land</option>
          </select>

          {/* THIS SEARCH BUTTON NOW WORKS */}
          <button onClick={handleSearch} className="bg-[#0A1A6B] text-white px-6 py-2 rounded-md font-semibold cursor-pointer">Search</button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10">
        <h3 className="text-2xl font-bold text-center text-[#0A1A6B] mb-6">Featured Properties ({filtered.length} found)</h3>
        {filtered.length === 0 && <p className="text-center py-10 text-[#4A90D9]">No property found for "{appliedSearch}" 😔 Try Itahari</p>}
        <div className="grid md:grid-cols-3 gap-6">
          {filtered.map((p) => (
            <div key={p.id} className="bg-white rounded-xl shadow p-3">
              <div className="h-40 bg-[#D6EAF8] rounded-lg flex items-center justify-center relative">
                <span className="absolute top-2 left-2 bg-[#A8CDEA] text-[#0A1A6B] text-xs px-3 py-1 rounded-full font-semibold">{p.type}</span>
                <span className="text-6xl">🏠</span>
              </div>
              <h4 className="font-bold text-lg mt-3 text-center text-[#0A1A6B]">{p.title}</h4>
              <p className="text-[#4A90D9] text-sm text-center">📍 {p.location}</p>
              <p className="font-bold text-center mt-1 text-[#0A1A6B]">{p.price}</p>
              <Link href={`/property?id=${p.id}`} className="block text-center">
  <button className="w-full bg-[#0A1A6B] text-white py-2 rounded-lg mt-3 font-semibold cursor-pointer">
    View
  </button>
</Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}