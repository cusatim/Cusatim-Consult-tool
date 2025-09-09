'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  Search, 
  Plus, 
  Clock, 
  Users, 
  FileText, 
  MoreVertical,
  Share2,
  Download,
  Edit,
  Trash2,
  Eye,
  Zap
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import type { RunOfShowContent } from '@/features/run-of-show/types'

interface RunOfShowDocument {
  id: string
  title: string
  description: string | null
  createdAt: string
  updatedAt: string
  status: 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'PUBLISHED' | 'ARCHIVED'
  visibility: 'PRIVATE' | 'TEAM' | 'PUBLIC'
  overview?: any
  stakeholders?: any
  workflow?: any
  timeline?: any
  _count?: {
    collaborators: number
    versions: number
    exports: number
  }
}

interface RunOfShowListProps {
  compact?: boolean
  showCreateButton?: boolean
}

/**
 * @component RunOfShowList
 * @purpose Dashboard integration component for viewing and managing Run of Show documents
 * @context Used in dashboard to display user's Run of Show library
 * @dependencies Document management API, navigation, toast notifications
 */
export function RunOfShowList({ compact = false, showCreateButton = true }: RunOfShowListProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [documents, setDocuments] = useState<RunOfShowDocument[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      setIsLoading(true)
      
      const response = await fetch('/api/run-of-show', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch documents')
      }

      const data = await response.json()
      setDocuments(data.documents || [])
      
    } catch (error) {
      console.error('Failed to load Run of Shows:', error)
      toast({
        title: 'Loading Failed',
        description: 'Unable to load your Run of Shows.',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleView = (id: string) => {
    router.push(`/run-of-show/${id}`)
  }

  const handleEdit = (id: string) => {
    router.push(`/run-of-show/${id}/edit`)
  }

  const handleShare = (doc: RunOfShowDocument) => {
    const shareUrl = `${window.location.origin}/run-of-show/${doc.id}`
    navigator.clipboard.writeText(shareUrl)
    toast({
      title: 'Link Copied',
      description: `Share link for "${doc.title}" has been copied to clipboard.`
    })
  }

  const handleExport = (doc: RunOfShowDocument) => {
    toast({
      title: 'Export Started',
      description: `Exporting "${doc.title}" as PDF...`
    })
  }

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/run-of-show/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Failed to delete document')
      }

      toast({
        title: 'Document Deleted',
        description: 'Run of Show has been deleted successfully.',
      })
      
      // Reload documents
      await loadDocuments()
    } catch (error) {
      console.error('Failed to delete document:', error)
      toast({
        title: 'Delete Failed',
        description: 'Unable to delete the Run of Show.',
        variant: 'destructive'
      })
    }
  }

  const handleOptimize = (doc: RunOfShowDocument) => {
    toast({
      title: 'QUEUE Optimization',
      description: 'Strategic optimization with QUEUE will be available in Stage 3.',
      variant: 'default'
    })
  }

  const filteredDocuments = documents.filter(doc => 
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (doc.description?.toLowerCase().includes(searchQuery.toLowerCase()) || false)
  )

  const getVisibilityColor = (visibility?: string) => {
    switch (visibility) {
      case 'PRIVATE': return 'bg-gray-100 text-gray-800'
      case 'TEAM': return 'bg-blue-100 text-blue-800'
      case 'PUBLIC': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800'
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800'
      case 'COMPLETED': return 'bg-blue-100 text-blue-800'
      case 'PUBLISHED': return 'bg-green-100 text-green-800'
      case 'ARCHIVED': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return date.toLocaleDateString()
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your Run of Shows...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!compact) {
    return (
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">My Run of Shows</h2>
            <p className="text-gray-600 mt-1">Strategic workflow documentation and process guides</p>
          </div>
          {showCreateButton && (
            <Button 
              onClick={() => router.push('/run-of-show/create')}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Run of Show
            </Button>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search Run of Shows..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Document Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map(doc => (
            <Card key={doc.id} className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-1">{doc.title}</CardTitle>
                    <CardDescription className="line-clamp-2 mt-1">
                      {doc.description}
                    </CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleView(doc.id)}>
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleEdit(doc.id)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleShare(doc)}>
                        <Share2 className="h-4 w-4 mr-2" />
                        Share
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleExport(doc)}>
                        <Download className="h-4 w-4 mr-2" />
                        Export PDF
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleOptimize(doc)}>
                        <Zap className="h-4 w-4 mr-2" />
                        Optimize with QUEUE
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => handleDelete(doc.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-3">
                  <Badge className={getStatusColor(doc.status)}>
                    {doc.status}
                  </Badge>
                  <Badge className={getVisibilityColor(doc.visibility)}>
                    {doc.visibility}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <div className="flex items-center gap-4">
                    {doc._count?.collaborators !== undefined && (
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {doc._count.collaborators} collaborators
                      </span>
                    )}
                    {doc._count?.versions !== undefined && (
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {doc._count.versions} versions
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t text-xs text-gray-500">
                  Updated {formatDate(doc.updatedAt)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredDocuments.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? 'No Run of Shows found' : 'No Run of Shows yet'}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchQuery 
                  ? 'Try adjusting your search terms'
                  : 'Create your first Run of Show to get started with strategic workflow documentation'
                }
              </p>
              {!searchQuery && showCreateButton && (
                <Button 
                  onClick={() => router.push('/run-of-show/create')}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Run of Show
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  // Compact view for dashboard widget
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">Recent Run of Shows</CardTitle>
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => router.push('/run-of-show/create')}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {filteredDocuments.slice(0, 3).map(doc => (
          <div 
            key={doc.id} 
            className="flex items-center justify-between py-2 hover:bg-gray-50 rounded cursor-pointer"
            onClick={() => handleView(doc.id)}
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{doc.title}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={`${getStatusColor(doc.status)} text-xs`}>
                  {doc.status}
                </Badge>
                <span className="text-xs text-gray-500">
                  {formatDate(doc.updatedAt)}
                </span>
              </div>
            </div>
            <Button variant="ghost" size="sm">
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {documents.length > 3 && (
          <Button 
            variant="link" 
            className="w-full mt-2 text-sm"
            onClick={() => router.push('/workspace')}
          >
            View all {documents.length} Run of Shows →
          </Button>
        )}
      </CardContent>
    </Card>
  )
}