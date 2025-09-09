import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

interface PublicDocumentPageProps {
  params: {
    slug: string
  }
}

// ISR Configuration: Regenerate at most once per hour
export const revalidate = 3600 // 1 hour

// Generate static params for public documents
export async function generateStaticParams() {
  try {
    const publicDocuments = await prisma.document.findMany({
      where: {
        isPublic: true,
        status: 'PUBLISHED'
      },
      select: { 
        slug: true 
      },
      take: 100 // Limit initial static generation
    })
    
    return publicDocuments
      .filter(doc => doc.slug)
      .map(doc => ({
        slug: doc.slug!
      }))
  } catch (error) {
    console.error('Error generating static params:', error)
    return []
  }
}

// Generate metadata for SEO
export async function generateMetadata({ params }: PublicDocumentPageProps): Promise<Metadata> {
  try {
    const document = await prisma.document.findUnique({
      where: { 
        slug: params.slug,
        isPublic: true,
        status: 'PUBLISHED'
      },
      select: {
        title: true,
        description: true,
        content: true,
        updatedAt: true,
        owner: {
          select: { name: true }
        }
      }
    })

    if (!document) {
      return {
        title: 'Document Not Found',
        description: 'The requested document could not be found.'
      }
    }

    return {
      title: document.title,
      description: document.description || `A playbook by ${document.owner?.name || 'Anonymous'}`,
      openGraph: {
        title: document.title,
        description: document.description || `A playbook by ${document.owner?.name || 'Anonymous'}`,
        type: 'article',
        publishedTime: document.updatedAt.toISOString(),
      },
      twitter: {
        card: 'summary',
        title: document.title,
        description: document.description || `A playbook by ${document.owner?.name || 'Anonymous'}`,
      }
    }
  } catch (error) {
    console.error('Error generating metadata:', error)
    return {
      title: 'Error Loading Document',
      description: 'There was an error loading this document.'
    }
  }
}

export default async function PublicDocumentPage({ params }: PublicDocumentPageProps) {
  try {
    const document = await prisma.document.findUnique({
      where: { 
        slug: params.slug,
        isPublic: true,
        status: 'PUBLISHED'
      },
      include: {
        owner: {
          select: {
            name: true,
            image: true
          }
        },
        organization: {
          select: {
            name: true
          }
        }
      }
    })

    if (!document) {
      notFound()
    }

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <Link 
                href="/explore" 
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                ← Explore More Playbooks
              </Link>
              <Link 
                href="/dashboard"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Your Own
              </Link>
            </div>
          </div>
        </header>

        {/* Document Content */}
        <main className="max-w-4xl mx-auto px-4 py-8">
          <article className="bg-white rounded-xl shadow-lg p-8">
            {/* Document Header */}
            <header className="mb-8 pb-6 border-b border-gray-200">
              <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                  {document.type}
                </span>
                <span>•</span>
                <span>Published {document.updatedAt.toLocaleDateString()}</span>
                {document.organization && (
                  <>
                    <span>•</span>
                    <span>by {document.organization.name}</span>
                  </>
                )}
              </div>
              
              <h1 className="text-4xl font-bold text-gray-900 mb-4">
                {document.title}
              </h1>
              
              {document.description && (
                <p className="text-xl text-gray-600 leading-relaxed">
                  {document.description}
                </p>
              )}

              {/* Author Info */}
              {document.owner && (
                <div className="flex items-center gap-3 mt-6">
                  {document.owner.image && (
                    <img 
                      src={document.owner.image} 
                      alt={document.owner.name || 'Author'} 
                      className="w-10 h-10 rounded-full"
                    />
                  )}
                  <div>
                    <p className="font-medium text-gray-900">
                      {document.owner.name || 'Anonymous'}
                    </p>
                    <p className="text-sm text-gray-600">Author</p>
                  </div>
                </div>
              )}
            </header>

            {/* Document Body */}
            <div className="prose prose-lg max-w-none">
              {document.content ? (
                <div dangerouslySetInnerHTML={{ 
                  __html: typeof document.content === 'string' 
                    ? document.content 
                    : JSON.stringify(document.content, null, 2)
                }} />
              ) : (
                <p className="text-gray-600 italic">No content available for this document.</p>
              )}
            </div>

            {/* Footer Actions */}
            <footer className="mt-12 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Link 
                    href="/auth/signup"
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Create Similar Document
                  </Link>
                  <button className="text-gray-600 hover:text-gray-800">
                    Share
                  </button>
                </div>
                
                <div className="text-sm text-gray-500">
                  Last updated: {document.updatedAt.toLocaleDateString()}
                </div>
              </div>
            </footer>
          </article>
        </main>
      </div>
    )
  } catch (error) {
    console.error('Error loading public document:', error)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Document</h1>
          <p className="text-gray-600 mb-6">There was an error loading this document.</p>
          <Link 
            href="/explore"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Explore Other Documents
          </Link>
        </div>
      </div>
    )
  }
}