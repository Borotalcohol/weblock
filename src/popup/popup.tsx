import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Hourglass, Plus, X } from "lucide-react";
import "../styles/tailwind.css";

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
  const [newUrl, setNewUrl] = useState<string>("");
  const [lockStartTime, setLockStartTime] = useState<string>("00:00:00");
  const [lockEndTime, setLockEndTime] = useState<string>("23:59:59");

  const [currentRules, setCurrentRules] = useState<
    chrome.declarativeNetRequest.Rule[]
  >([]);

  const [loading, setLoading] = useState(false);

  const handleAddURL = (url: string) => {
    if (!url || url.length === 0) return;

    // Find the maximum id present in current rules
    const maxId = currentRules.reduce(
      (max: number, rule: chrome.declarativeNetRequest.Rule) =>
        rule.id > max ? rule.id : max,
      0,
    );

    const rule = {
      id: maxId + 1,
      priority: 1,
      action: {
        type: "redirect",
        redirect: {
          extensionPath: "/locked.html",
        },
      },
      condition: {
        urlFilter: `||${url}`,
        resourceTypes: ["main_frame"],
      },
    } as chrome.declarativeNetRequest.Rule;

    console.log("New Rule: ", rule);

    setLoading(true);
    chrome.declarativeNetRequest
      .updateDynamicRules({
        removeRuleIds: [],
        addRules: [rule],
      })
      .then(() => {
        console.log("Succeded update dynamic rules request, fetching rules...");
        return fetchCurrentRules();
      })
      .then((rules) => {
        console.log("New Dynamic Rules: ", rules);
        setCurrentRules(rules);
      })
      .catch((err) => {
        console.error("Error updating dynamic rules: ", err);
      })
      .finally(() => {
        setLoading(false);
      });

    setNewUrl("");
  };

  const handleRemoveURL = (url: string) => {
    // Find rule to be removed using url
    const rule: chrome.declarativeNetRequest.Rule | undefined =
      currentRules.find((rule) => rule.condition.urlFilter?.slice(2) === url);
    if (!rule) return;

    chrome.declarativeNetRequest
      .updateDynamicRules({
        removeRuleIds: [rule.id],
        addRules: [],
      })
      .then(() => {
        console.log("Successfully removed rule");
        return fetchCurrentRules();
      })
      .then((rules) => {
        console.log("New Dynamic Rules: ", rules);
        setCurrentRules(rules);
      })
      .catch((err) => console.error("Error removing rule: ", err));
  };

  const fetchCurrentRules = async (): Promise<
    chrome.declarativeNetRequest.Rule[]
  > => {
    return chrome.declarativeNetRequest.getDynamicRules();
  };

  useEffect(() => {
    fetchCurrentRules().then((rules) => {
      console.log("Current Dynamic Rules: ", rules);
      setCurrentRules(rules);
    });
  }, []);

  return (
    <div className="w-full">
      <h1 className="text-xl font-semibold">WebLock</h1>
      <div className="flex flex-col gap-3 mt-4 w-full">
        <div className="flex flex-col gap-1">
          <label className="text-md p-0 m-0">URLs</label>
          <div className="flex items-center gap-2">
            <input
              type="url"
              className="w-full text-black px-3 py-2 rounded-md h-10"
              placeholder="Enter URL here..."
              value={newUrl}
              onChange={(e) => setNewUrl(e.currentTarget.value)}
            />
            <button
              type="button"
              className="bg-white w-10 h-10 flex items-center justify-center rounded-md"
              onClick={loading ? () => {} : () => handleAddURL(newUrl)}
              disabled={loading}
            >
              {loading ? (
                <Hourglass className="w-4 h-4 text-black" />
              ) : (
                <Plus className="w-4 h-4 text-black" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap mt-2">
            {currentRules.map((rule, i) => {
              if (!rule.condition || !rule.condition.urlFilter) return <></>;
              const url = rule.condition.urlFilter.slice(2);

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
