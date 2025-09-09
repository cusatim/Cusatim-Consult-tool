"use client"

import { motion } from "framer-motion"
import {
  MoreHorizontal,
  Edit,
  Eye,
  Share,
  Copy,
  Trash2,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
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

interface DocumentCardProps {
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

export function DocumentCard({ document, onDocumentClick }: DocumentCardProps) {
  const status = statusConfig[document.status] || statusConfig.draft
  const StatusIcon = status.icon
  const progress = document.progress || 0

  return (
    <motion.div whileHover={{ y: -4, scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.2 }}>
      <Card
        className="h-full cursor-pointer hover:shadow-lg transition-shadow"
        onClick={() => onDocumentClick(document.id)}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-card-foreground line-clamp-2 mb-2">{document.title}</h3>
              <Badge variant="outline" className={cn(status.color, status.darkColor, "text-xs")}>
                <StatusIcon className="h-3 w-3 mr-1" />
                {status.label}
              </Badge>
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
                <DropdownMenuItem>
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex -space-x-2">
                <Avatar className="h-6 w-6 border-2 border-background">
                  <AvatarFallback className="text-xs">{document.owner?.initials || "U"}</AvatarFallback>
                </Avatar>
                {document.collaborators?.slice(0, 2).map((collaborator, index) => (
                  <Avatar key={index} className="h-6 w-6 border-2 border-background">
                    <AvatarFallback className="text-xs">{collaborator.initials}</AvatarFallback>
                  </Avatar>
                ))}
                {(document.collaborators?.length || 0) > 2 && (
                  <Avatar className="h-6 w-6 border-2 border-background">
                    <AvatarFallback className="text-xs">+{(document.collaborators?.length || 0) - 2}</AvatarFallback>
                  </Avatar>
                )}
              </div>
              <div className="flex items-center text-xs text-muted-foreground">
                <Clock className="h-3 w-3 mr-1" />
                {formatRelativeTime(document.updatedAt || new Date())}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {document.tags?.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {(document.tags?.length || 0) > 2 && (
                <Badge variant="secondary" className="text-xs">
                  +{(document.tags?.length || 0) - 2}
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}