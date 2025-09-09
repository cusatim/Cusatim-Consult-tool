"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Grid3X3,
  List,
  Calendar,
  Search,
  Filter,
  X,
  Zap,
  Shield,
  Target,
  ChevronDown,
  FilterX,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import PlaybookCreator from "@/features/playbook-creation/components/PlaybookCreator"
import WorkstreamCreator from "@/features/workstream/components/WorkstreamCreator"
import { DocumentViewer } from "./DocumentViewer"
import { DocumentApi } from "../api/DocumentApi"
import { DocumentCard } from "./DocumentCard"
import { DocumentListItem } from "./DocumentListItem"
import { DocumentSidebar } from "./DocumentSidebar"

type ViewMode = "grid" | "list" | "calendar"
type DocumentStatus = "draft" | "review" | "active" | "updating" | "archived"
type DocumentType = "playbook" | "workstream" | "policy" | "strategy"

interface Document {
  id: string
  title: string
  type: DocumentType
  status: DocumentStatus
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

const statusConfig = {
  draft: { label: "Draft" },
  review: { label: "Review" },
  active: { label: "Active" },
  updating: { label: "Updating" },
  archived: { label: "Archived" },
}

export default function DocumentWorkspace() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [searchQuery, setSearchQuery] = useState("")
  const [filters, setFilters] = useState({
    status: [] as DocumentStatus[],
    type: [] as DocumentType[],
    tags: [] as string[],
  })
  const [showNewDocModal, setShowNewDocModal] = useState(false)
  const [showPlaybookCreator, setShowPlaybookCreator] = useState(false)
  const [showWorkstreamCreator, setShowWorkstreamCreator] = useState(false)
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadDocuments = async () => {
      try {
        const docs = await DocumentApi.getDocuments()
        setDocuments(docs)
      } catch (error) {
        console.error("Failed to load documents:", error)
      } finally {
        setLoading(false)
      }
    }

    loadDocuments()
  }, [])

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesStatus = filters.status.length === 0 || filters.status.includes(doc.status)
    const matchesType = filters.type.length === 0 || filters.type.includes(doc.type)
    const matchesTags = filters.tags.length === 0 || filters.tags.some((tag) => doc.tags.includes(tag))

    return matchesSearch && matchesStatus && matchesType && matchesTags
  })

  const allTags = Array.from(new Set(documents.flatMap((doc) => doc.tags)))

  const clearAllFilters = () => {
    setFilters({
      status: [],
      type: [],
      tags: [],
    })
  }

  const hasActiveFilters = filters.status.length > 0 || filters.type.length > 0 || filters.tags.length > 0

  const documentTypes = [
    {
      id: "playbook",
      title: "Create New Playbook",
      description: "Interactive strategic playbook with guided questions",
      icon: Zap,
      color:
        "bg-blue-50 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/50 dark:border-blue-800 dark:hover:bg-blue-900/50",
      iconColor: "text-blue-600 dark:text-blue-400",
      action: "create-playbook",
    },
    {
      id: "workstream",
      title: "Workstream", // Renamed from "Standard Operating Procedure"
      description: "Step-by-step process documentation and workflows",
      icon: FileText,
      color:
        "bg-green-50 border-green-200 hover:bg-green-100 dark:bg-green-950/50 dark:border-green-800 dark:hover:bg-green-900/50",
      iconColor: "text-green-600 dark:text-green-400",
      action: "create-workstream",
    },
    {
      id: "policy",
      title: "Policy Document",
      description: "Organizational policies and guidelines",
      icon: Shield,
      color:
        "bg-purple-50 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/50 dark:border-purple-800 dark:hover:bg-purple-900/50",
      iconColor: "text-purple-600 dark:text-purple-400",
      action: "create-policy",
    },
    {
      id: "strategy",
      title: "Strategy Document",
      description: "High-level strategic planning and roadmaps",
      icon: Target,
      color:
        "bg-orange-50 border-orange-200 hover:bg-orange-100 dark:bg-orange-950/50 dark:border-orange-800 dark:hover:bg-orange-900/50",
      iconColor: "text-orange-600 dark:text-orange-400",
      action: "create-strategy",
    },
  ]

  const handleDocumentTypeSelect = (action: string) => {
    setShowNewDocModal(false)

    if (action === "create-playbook") {
      setShowPlaybookCreator(true)
    } else if (action === "create-workstream") {
      setShowWorkstreamCreator(true)
    } else {
      console.log(`Creating ${action}`)
    }
  }

  const handleBackToDashboard = () => {
    setShowPlaybookCreator(false)
    setShowWorkstreamCreator(false)
    const loadDocuments = async () => {
      try {
        const docs = await DocumentApi.getDocuments()
        setDocuments(docs)
      } catch (error) {
        console.error("Failed to reload documents:", error)
      }
    }
    loadDocuments()
  }

  const handleDocumentClick = (documentId: string) => {
    setViewingDocumentId(documentId)
  }

  const handleBackFromViewer = () => {
    setViewingDocumentId(null)
  }

  if (showPlaybookCreator) {
    return <PlaybookCreator onBack={handleBackToDashboard} />
  }

  if (showWorkstreamCreator) {
    return <WorkstreamCreator onBack={handleBackToDashboard} />
  }

  if (viewingDocumentId) {
    return <DocumentViewer documentId={viewingDocumentId} onBack={handleBackFromViewer} />
  }

  return (
    <div className="flex h-screen bg-background">
      <DocumentSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        onNewDocument={() => setShowNewDocModal(true)}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-background border-b border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">My Workspace</h2>
              <p className="text-muted-foreground">Manage your strategic documents and playbooks</p>
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    Filter
                    {hasActiveFilters && (
                      <Badge variant="secondary" className="ml-2 h-5 w-5 p-0 text-xs">
                        {filters.status.length + filters.type.length + filters.tags.length}
                      </Badge>
                    )}
                    <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                  {Object.entries(statusConfig).map(([status, config]) => (
                    <DropdownMenuCheckboxItem
                      key={status}
                      checked={filters.status.includes(status as DocumentStatus)}
                      onCheckedChange={(checked) => {
                        setFilters((prev) => ({
                          ...prev,
                          status: checked
                            ? [...prev.status, status as DocumentStatus]
                            : prev.status.filter((s) => s !== status),
                        }))
                      }}
                    >
                      <config.icon className="h-4 w-4 mr-2" />
                      {config.label}
                    </DropdownMenuCheckboxItem>
                  ))}

                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
                  {documentTypes.map((type) => (
                    <DropdownMenuCheckboxItem
                      key={type.id}
                      checked={filters.type.includes(type.id as DocumentType)}
                      onCheckedChange={(checked) => {
                        setFilters((prev) => ({
                          ...prev,
                          type: checked
                            ? [...prev.type, type.id as DocumentType]
                            : prev.type.filter((t) => t !== type.id),
                        }))
                      }}
                    >
                      <type.icon className="h-4 w-4 mr-2" />
                      {type.title.replace("Create New ", "")}
                    </DropdownMenuCheckboxItem>
                  ))}

                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Filter by Tags</DropdownMenuLabel>
                  {allTags.slice(0, 8).map((tag) => (
                    <DropdownMenuCheckboxItem
                      key={tag}
                      checked={filters.tags.includes(tag)}
                      onCheckedChange={(checked) => {
                        setFilters((prev) => ({
                          ...prev,
                          tags: checked ? [...prev.tags, tag] : prev.tags.filter((t) => t !== tag),
                        }))
                      }}
                    >
                      {tag}
                    </DropdownMenuCheckboxItem>
                  ))}

                  {hasActiveFilters && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={clearAllFilters}>
                        <FilterX className="h-4 w-4 mr-2" />
                        Clear All Filters
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="flex items-center border border-border rounded-md">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className="rounded-r-none"
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className="rounded-none"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "calendar" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("calendar")}
                  className="rounded-l-none"
                >
                  <Calendar className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            {hasActiveFilters && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Active filters:</span>
                {filters.status.map((status) => (
                  <Badge key={status} variant="secondary" className="text-xs">
                    {statusConfig[status].label}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          status: prev.status.filter((s) => s !== status),
                        }))
                      }
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
                {filters.type.map((type) => (
                  <Badge key={type} variant="secondary" className="text-xs">
                    {type}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          type: prev.type.filter((t) => t !== type),
                        }))
                      }
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
                {filters.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          tags: prev.tags.filter((t) => t !== tag),
                        }))
                      }
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">3</AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground">collaborators online</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-muted-foreground">Loading documents...</div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {viewMode === "grid" && (
                <motion.div
                  key="grid"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                >
                  {filteredDocuments.map((doc) => (
                    <DocumentCard key={doc.id} document={doc} onDocumentClick={handleDocumentClick} />
                  ))}
                </motion.div>
              )}

              {viewMode === "list" && (
                <motion.div
                  key="list"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-2"
                >
                  {filteredDocuments.map((doc) => (
                    <DocumentListItem key={doc.id} document={doc} onDocumentClick={handleDocumentClick} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      <Dialog open={showNewDocModal} onOpenChange={setShowNewDocModal}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold">Create New Document</DialogTitle>
              <Button variant="ghost" size="sm" onClick={() => setShowNewDocModal(false)} className="h-8 w-8 p-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {documentTypes.map((type) => (
              <motion.div key={type.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Card
                  className={cn("cursor-pointer transition-all duration-200 border-2", type.color)}
                  onClick={() => handleDocumentTypeSelect(type.action)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className={cn("p-3 rounded-lg", type.color)}>
                        <type.icon className={cn("h-6 w-6", type.iconColor)} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-card-foreground line-clamp-2 mb-2">{type.title}</h3>
                        <p className="text-sm text-muted-foreground">{type.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

