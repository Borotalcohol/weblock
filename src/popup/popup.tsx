import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "../styles/tailwind.css";
import { Plus, X } from "lucide-react";

const Popup = () => {
  const DAYS = [
    { id: "mon", value: "M" },
    { id: "tue", value: "T" },
    { id: "wed", value: "W" },
    { id: "thu", value: "T" },
    { id: "fri", value: "F" },
    { id: "sat", value: "S" },
    { id: "sun", value: "S" },
  ];

  const [selected, setSelected] = useState("mon");
  const [lockedUrls, setLockedUrls] = useState<string[]>([
    "gemini.google.com",
    "chatgpt.com",
    "claude.ai",
  ]);
  const [newUrl, setNewUrl] = useState<string>("");
  const [lockStartTime, setLockStartTime] = useState<string>("00:00:00");
  const [lockEndTime, setLockEndTime] = useState<string>("23:59:59");

  const handleAddURL = (url: string) => {
    if (!url || url.length === 0) return;

    setLockedUrls((current) => [...current, url]);
    setNewUrl("");
  };

  const handleRemoveURL = (url: string) => {
    let newUrls = lockedUrls.filter((u) => u !== url);
    setLockedUrls(newUrls);
  };

  return (
    <div className="w-full">
      <h1 className="text-xl font-semibold">WebLock</h1>
      <div className="flex flex-col gap-3 mt-4 w-full">
        <div className="flex flex-col gap-1">
          <label className="text-md p-0 m-0">URLs</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              className="w-full text-black px-3 py-2 rounded-md h-10"
              placeholder="Enter URL here..."
              value={newUrl}
              onChange={(e) => setNewUrl(e.currentTarget.value)}
            />
            <button
              type="button"
              className="bg-white w-10 h-10 flex items-center justify-center rounded-md"
              onClick={() => handleAddURL(newUrl)}
            >
              <Plus className="w-4 h-4 text-black" />
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap mt-2">
            {lockedUrls.map((url, i) => {
              return (
                <div
                  key={`url-${i}`}
                  className="py-0.5 px-2 rounded-full bg-white/50 text-black flex items-center gap-1"
                >
                  <p className="p-0 m-0">{url}</p>
                  <button className="" onClick={() => handleRemoveURL(url)}>
                    <X className="w-3 h-3 p-0 m-0 text-black" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-md p-0 m-0">Time</label>
          <div className="flex justify-between gap-1 w-full">
            {DAYS.map((d) => (
              <button
                id={d.id}
                key={d.id}
                type="button"
                className="rounded-full p-2 bg-white text-black border-none w-8 h-8"
                style={{
                  opacity: selected === d.id ? "1" : "0.5",
                }}
                onClick={() => setSelected(d.id)}
              >
                {d.value}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-start content-between gap-6">
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-md p-0 m-0">From</label>
            <input
              type="time"
              id="startLockTime"
              className="w-full px-3 py-2 rounded-md text-black h-10"
              value={lockStartTime}
              onChange={(e) => setLockStartTime(e.currentTarget.value)}
            />
          </div>
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-md p-0 m-0">To</label>
            <input
              type="time"
              id="endLockTime"
              className="w-full px-3 py-2 rounded-md text-black h-10"
              value={lockEndTime}
              onChange={(e) => setLockEndTime(e.currentTarget.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="w-full mt-3 px-3 py-2 rounded-md bg-white text-black"
        >
          Save
        </button>
      </div>
    </div>
  );
};

const container = document.getElementById("root");
const root = createRoot(container as HTMLDivElement);
root.render(<Popup />);
