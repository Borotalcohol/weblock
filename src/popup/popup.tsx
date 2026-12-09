import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Hourglass, Plus, X } from "lucide-react";
import "../styles/tailwind.css";

// We would typically perform a check like endTime > startTime,
// to make sure the end time is after the start one.
// However, this would mean allowing a single slot of blocked time per day,
// while my current usage goal is to block websites OUTSIDE working hours
// (e.g. block websites from 00:00 to 08:00 and from 18:00 to 23:59)
// For this reason we will drop that check and work out that specific situation.
type Interval = {
  startTime: string;
  endTime: string;
};

type WeekDay = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
const WEEKDAYS: WeekDay[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

type BlockIntervals = { [key in WeekDay]: Interval };

type TimedRules = {
  rules: chrome.declarativeNetRequest.Rule[];
  blockIntervals: BlockIntervals;
};

const Popup = () => {
  const [newUrl, setNewUrl] = useState<string>("");
  const [selectedWeekDay, setSelectedWeekDay] = useState<WeekDay>("mon");
  const [blockIntervals, setBlockIntervals] = useState<BlockIntervals | null>(
    null,
  );
  const [hasIntervalsPendingChanges, setHasIntervalsPendingChanges] =
    useState(false);

  // The set of rules that is persisted and synced in the browser storage.
  // This means that rules stored here might NOT actually be active.
  // Note: Storage rules will ALWAYS contain the last updates of rules and intervals,
  // so that any mismatch between storage and active rules will simply be solved by
  // adopting what is present in the storage.
  const [storageRules, setStorageRules] = useState<TimedRules | null>(null);

  // The set of active rules.
  // These rules were created by calling `chrome.declarativeNetRequest.updateDynamicRules`.
  const [activeRules, setActiveRules] = useState<
    chrome.declarativeNetRequest.Rule[]
  >([]);

  const [loading, setLoading] = useState(false);

  const handleAddURL = (url: string) => {
    if (!url || url.length === 0) return;

    // Find the maximum id present in current storage rules
    const maxId =
      storageRules && storageRules.rules.length > 0
        ? storageRules.rules.reduce(
            (max: number, rule: chrome.declarativeNetRequest.Rule) =>
              rule.id > max ? rule.id : max,
            0,
          )
        : 0;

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

    const newRules = [...(storageRules?.rules ?? []), rule];
    console.log("New Rules: ", newRules);
    setLoading(true);

    chrome.storage.local
      .set({
        timedRules: {
          rules: newRules,
          blockIntervals: storageRules?.blockIntervals,
        },
      })
      .then(() => {
        console.log(
          "Succesfully updated storage rules, fetching again to sync...",
        );
        return fetchStorageRules();
      })
      .then((res) => {
        console.log(
          "Got updated status of storage rules after creation: ",
          res.timedRules,
        );
        if (res.timedRules) setStorageRules(res.timedRules);
      })
      .catch((err) => {
        console.error("Error updating storage rules: ", err);
      })
      .finally(() => {
        setLoading(false);
      });

    // setLoading(true);
    // chrome.declarativeNetRequest
    //   .updateDynamicRules({
    //     removeRuleIds: [],
    //     addRules: [rule],
    //   })
    //   .then(() => {
    //     console.log("Succeded update dynamic rules request, fetching rules...");
    //     return fetchCurrentRules();
    //   })
    //   .then((rules) => {
    //     console.log("New Dynamic Rules: ", rules);
    //     setCurrentRules(rules);
    //   })
    //   .catch((err) => {
    //     console.error("Error updating dynamic rules: ", err);
    //   })
    //   .finally(() => {
    //     setLoading(false);
    //   });

    setNewUrl("");
  };

  const handleRemoveURL = (url: string) => {
    // Find rule to be removed using url
    // const rule: chrome.declarativeNetRequest.Rule | undefined =
    //   currentRules.find((rule) => rule.condition.urlFilter?.slice(2) === url);
    // if (!rule) return;
    // chrome.declarativeNetRequest
    //   .updateDynamicRules({
    //     removeRuleIds: [rule.id],
    //     addRules: [],
    //   })
    //   .then(() => {
    //     console.log("Successfully removed rule");
    //     return fetchCurrentRules();
    //   })
    //   .then((rules) => {
    //     console.log("New Dynamic Rules: ", rules);
    //     setCurrentRules(rules);
    //   })
    //   .catch((err) => console.error("Error removing rule: ", err));

    if (!storageRules) return;
    const rule = storageRules?.rules.find(
      (r) => r.condition.urlFilter?.slice(2) === url,
    );
    if (!rule) return;

    let newStorageRules = structuredClone(storageRules);
    newStorageRules.rules = newStorageRules.rules.filter(
      (r) => r.id !== rule.id,
    );
    setStorageRules(newStorageRules);
  };

  const handleBlockIntervalsChange = (
    type: "start" | "end",
    newValue: string,
  ) => {
    if (!blockIntervals) return;

    let newBlockIntervals = structuredClone(blockIntervals);
    let weekDayKey: keyof typeof newBlockIntervals = selectedWeekDay;

    newBlockIntervals[weekDayKey].startTime =
      type === "start" ? newValue : newBlockIntervals[weekDayKey].startTime;
    newBlockIntervals[weekDayKey].endTime =
      type === "end" ? newValue : newBlockIntervals[weekDayKey].endTime;

    setBlockIntervals(newBlockIntervals);
  };

  const handleUpdateBlockTime = () => {
    if (!blockIntervals || !storageRules) return;

    const newBlockIntervals = structuredClone(blockIntervals);
    const currStorageRules = structuredClone(storageRules);
    setStorageRules({ ...currStorageRules, blockIntervals: newBlockIntervals });
    setHasIntervalsPendingChanges(false);
  };

  const fetchStorageRules = async (): Promise<{
    timedRules: TimedRules | null;
  }> => {
    return chrome.storage.local.get("timedRules");
  };

  const fetchActiveRules = async (): Promise<
    chrome.declarativeNetRequest.Rule[]
  > => {
    return chrome.declarativeNetRequest.getDynamicRules();
  };

  useEffect(() => {
    // Fetch storage rules and update state
    fetchStorageRules().then((res) => {
      if (!res || Object.keys(res).length === 0 || !res.timedRules) {
        console.log(
          "No rules were found in the storage, setting the default block intervals with empty rules array...",
        );
        let defaultBlockTime: Interval = {
          startTime: "00:00",
          endTime: "23:59",
        };
        const newBlockIntervals: BlockIntervals = {
          mon: structuredClone(defaultBlockTime),
          tue: structuredClone(defaultBlockTime),
          wed: structuredClone(defaultBlockTime),
          thu: structuredClone(defaultBlockTime),
          fri: structuredClone(defaultBlockTime),
          sat: structuredClone(defaultBlockTime),
          sun: structuredClone(defaultBlockTime),
        };
        const newStorageRules = {
          rules: [],
          blockIntervals: structuredClone(newBlockIntervals),
        };
        setStorageRules(structuredClone(newStorageRules));
        setBlockIntervals(structuredClone(newBlockIntervals));
        return;
      }

      console.log("Storage rules: ", res.timedRules);
      setStorageRules(structuredClone(res.timedRules));
      setBlockIntervals(structuredClone(res.timedRules.blockIntervals));
    });
  }, []);

  useEffect(() => {
    if (
      JSON.stringify(blockIntervals) !==
      JSON.stringify(storageRules?.blockIntervals)
    ) {
      setHasIntervalsPendingChanges(true);
      console.log("Has changes to be applied");
    } else {
      console.log("No changes");
      setHasIntervalsPendingChanges(false);
    }
  }, [blockIntervals]);

  useEffect(() => {
    console.log("Updated storage rules: ", storageRules);
  }, [storageRules]);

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
            {storageRules &&
              storageRules.rules &&
              storageRules.rules.map((rule, i) => {
                if (!rule.condition || !rule.condition.urlFilter)
                  return <div>null condition or urlfilter</div>;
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
            {WEEKDAYS.map((wd) => (
              <button
                id={wd}
                key={wd}
                type="button"
                className="rounded-full p-2 bg-white text-black border-none w-8 h-8"
                style={{
                  opacity: selectedWeekDay === wd ? "1" : "0.5",
                }}
                onClick={() => setSelectedWeekDay(wd)}
              >
                {wd[0].toUpperCase()}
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
              value={
                blockIntervals
                  ? blockIntervals[selectedWeekDay].startTime
                  : "00:00"
              }
              onChange={(e) =>
                handleBlockIntervalsChange("start", e.currentTarget.value)
              }
            />
          </div>
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-md p-0 m-0">To</label>
            <input
              type="time"
              id="endLockTime"
              className="w-full px-3 py-2 rounded-md text-black h-10"
              value={
                blockIntervals
                  ? blockIntervals[selectedWeekDay].endTime
                  : "23:59:59"
              }
              onChange={(e) =>
                handleBlockIntervalsChange("end", e.currentTarget.value)
              }
            />
          </div>
        </div>

        <button
          type="button"
          className="w-full mt-3 px-3 py-2 rounded-md bg-white text-black"
          onClick={
            hasIntervalsPendingChanges
              ? () => handleUpdateBlockTime()
              : () => {}
          }
          style={{
            opacity: hasIntervalsPendingChanges ? "1" : "0.5",
          }}
          disabled={!hasIntervalsPendingChanges}
        >
          {hasIntervalsPendingChanges ? "Save" : "Up to date"}
        </button>
      </div>
    </div>
  );
};

const container = document.getElementById("root");
const root = createRoot(container as HTMLDivElement);
root.render(<Popup />);
