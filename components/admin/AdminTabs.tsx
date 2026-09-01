"use client";

interface AdminTabsProps {
  tabs: { id: string; label: string; icon: string }[];
  activeTab: string;
  onChange: (tab: string) => void;
}

export function AdminTabs({ tabs, activeTab, onChange }: AdminTabsProps) {
  return (
    <div style={{ display: "flex", gap: "4px", background: "#f3f4f6", padding: "4px", borderRadius: "10px" }}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "0.85rem",
            fontWeight: 600,
            border: "none",
            background: activeTab === tab.id ? "#0B192C" : "transparent",
            color: activeTab === tab.id ? "#fff" : "#6b7280",
            cursor: "pointer",
            transition: "all 0.15s",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <span>{tab.icon}</span>
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}