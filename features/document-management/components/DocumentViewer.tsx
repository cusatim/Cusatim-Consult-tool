"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Download, Share2, Edit3, Clock, User, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import type { Document } from "../types"
import { DocumentApi } from "../api/DocumentApi"

interface DocumentViewerProps {
  documentId: string
  onBack: () => void
}

export function DocumentViewer({ documentId, onBack }: DocumentViewerProps) {
  const [document, setDocument] = useState<Document | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadDocument = async () => {
      try {
        const doc = await DocumentApi.getDocument(documentId)
        setDocument(doc)
      } catch (error) {
        console.error("Failed to load document:", error)
      } finally {
        setLoading(false)
      }
    }

    loadDocument()
  }, [documentId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading document...</div>
      </div>
    )
  }

  if (!document) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-muted-foreground">Document not found</div>
        <Button onClick={onBack} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800"
      case "review":
        return "bg-yellow-100 text-yellow-800"
      case "draft":
        return "bg-gray-100 text-gray-800"
      case "archived":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "playbook":
        return "bg-blue-100 text-blue-800"
      case "workstream":
        return "bg-green-100 text-green-800"
      case "policy":
        return "bg-purple-100 text-purple-800"
      case "strategy":
        return "bg-orange-100 text-orange-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button onClick={onBack} variant="ghost" size="sm">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm">
            <Edit3 className="w-4 h-4 mr-2" />
            Edit
          </Button>
          <Button variant="outline" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Document Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-balance">{document.title}</h1>
            {document.description && <p className="text-lg text-muted-foreground">{document.description}</p>}
          </div>

          <div className="flex items-center space-x-2">
            <Badge className={getStatusColor(document.status)}>{document.status}</Badge>
            <Badge className={getTypeColor(document.type)}>{document.type}</Badge>
          </div>
        </div>

        {/* Metadata */}
        <div className="flex items-center space-x-6 text-sm text-muted-foreground">
          <div className="flex items-center space-x-1">
            <User className="w-4 h-4" />
            <span>{document.createdBy}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="w-4 h-4" />
            <span>Updated {document.lastModified.toLocaleDateString()}</span>
          </div>
          {document.collaborators.length > 0 && (
            <div className="flex items-center space-x-1">
              <User className="w-4 h-4" />
              <span>
                {document.collaborators.length} collaborator{document.collaborators.length > 1 ? "s" : ""}
              </span>
            </div>
          )}
        </div>

        {/* Tags */}
        {document.tags.length > 0 && (
          <div className="flex items-center space-x-2">
            <Tag className="w-4 h-4 text-muted-foreground" />
            <div className="flex flex-wrap gap-1">
              {document.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      <Separator />

      {/* Document Content */}
      <div className="prose prose-gray max-w-none">
        {document.content ? (
          <div dangerouslySetInnerHTML={{ __html: document.content }} />
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <p>This document doesn't have content yet.</p>
            <Button className="mt-4" onClick={() => {}}>
              <Edit3 className="w-4 h-4 mr-2" />
              Add Content
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
