"use client"

import { motion } from "framer-motion"
import { MoreHorizontal, Edit, Eye, Share, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

interface Document {
  id: string
  title: string
  type: "playbook" | "workstream" | "policy" | "strategy"
  status: "draft" | "review" | "active" | "updating" | "archived"
  progress: number
  owner: {
    name: string
    avatar: string
    initials: string
  }
  collaborators: Array<{
    name: string
    avatar: string
    initials: string
  }>
  createdAt: Date
  updatedAt: Date
  tags: string[]
  thumbnail?: string
}

interface DocumentListItemProps {
  document: Document
  onDocumentClick: (id: string) => void
}

const statusConfig = {
  draft: {
    label: "Draft",
    color: "bg-blue-100 text-blue-800 border-blue-200",
    icon: Edit,
    darkColor: "dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
  },
  review: {
    label: "Review",
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    icon: Eye,
    darkColor: "dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800",
  },
  active: {
    label: "Active",
    color: "bg-green-100 text-green-800 border-green-200",
    icon: Clock,
    darkColor: "dark:bg-green-900/20 dark:text-green-400 dark:border-green-800",
  },
  updating: {
    label: "Updating",
    color: "bg-orange-100 text-orange-800 border-orange-200",
    icon: Clock,
    darkColor: "dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800",
  },
  archived: {
    label: "Archived",
    color: "bg-gray-100 text-gray-800 border-gray-200",
    icon: Clock,
    darkColor: "dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800",
  },
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

  if (diffInHours < 1) return "Just now"
  if (diffInHours < 24) return `${diffInHours}h ago`

  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `${diffInDays}d ago`

  return date.toLocaleDateString()
}

export function DocumentListItem({ document, onDocumentClick }: DocumentListItemProps) {
  const status = statusConfig[document.status] || statusConfig.draft
  const StatusIcon = status.icon
  const progress = document.progress || 0

  return (
    <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
      <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => onDocumentClick(document.id)}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 flex-1">
              <div className="flex-1">
                <h3 className="font-semibold text-card-foreground mb-1">{document.title}</h3>
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <Badge variant="outline" className={cn(status.color, status.darkColor, "text-xs")}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {status.label}
                  </Badge>
                  <span>{progress}% complete</span>
                  <span>Updated {formatRelativeTime(document.updatedAt || new Date())}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Progress value={progress} className="w-20 h-2" />
                <div className="flex -space-x-1">
                  <Avatar className="h-6 w-6 border-2 border-background">
                    <AvatarFallback className="text-xs">{document.owner?.initials || "U"}</AvatarFallback>
                  </Avatar>
                  {document.collaborators?.slice(0, 2).map((collaborator, index) => (
                    <Avatar key={index} className="h-6 w-6 border-2 border-background">
                      <AvatarFallback className="text-xs">{collaborator.initials}</AvatarFallback>
                    </Avatar>
                  ))}
                </div>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Edit className="h-4 w-4 mr-2" />
                  Continue Editing
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Share className="h-4 w-4 mr-2" />
                  Share
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}