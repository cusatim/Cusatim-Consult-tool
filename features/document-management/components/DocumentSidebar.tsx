"use client"

import { motion } from "framer-motion"
import {
  FileText,
  BookOpen,
  CheckCircle,
  Users,
  Archive,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface DocumentSidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  onNewDocument: () => void
}

const sidebarItems = [
  { id: "workspace", label: "My Workspace", icon: FileText, active: true },
  { id: "active", label: "Active Playbooks", icon: BookOpen, count: 3 },
  { id: "published", label: "Published Documents", icon: CheckCircle, count: 2 },
  { id: "team", label: "Team Templates", icon: Users, count: 5 },
  { id: "archive", label: "Archive", icon: Archive, count: 1 },
  { id: "settings", label: "Settings", icon: Settings },
]

export function DocumentSidebar({ collapsed, onToggleCollapse, onNewDocument }: DocumentSidebarProps) {
  return (
    <motion.div
      initial={false}
      animate={{ width: collapsed ? 64 : 256 }}
      className="bg-sidebar border-r border-sidebar-border flex flex-col"
    >
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          {!collapsed && <h1 className="text-lg font-semibold text-sidebar-foreground">Document Hub</h1>}
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="text-sidebar-foreground hover:bg-sidebar-accent"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <nav className="flex-1 p-2">
        {sidebarItems.map((item) => (
          <motion.div key={item.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              variant={item.active ? "default" : "ghost"}
              className={cn(
                "w-full justify-start mb-1 text-sidebar-foreground",
                item.active && "bg-sidebar-primary text-sidebar-primary-foreground",
                !item.active && "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {!collapsed && (
                <>
                  <span className="ml-2">{item.label}</span>
                  {item.count && (
                    <Badge variant="secondary" className="ml-auto">
                      {item.count}
                    </Badge>
                  )}
                </>
              )}
            </Button>
          </motion.div>
        ))}
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-sidebar-border">
          <Button
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={onNewDocument}
          >
            <Plus className="h-4 w-4 mr-2" />
            New Document
          </Button>
        </div>
      )}
    </motion.div>
  )
}