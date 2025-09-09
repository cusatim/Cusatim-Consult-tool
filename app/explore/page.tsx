import { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'

// ISR Configuration: Regenerate at most once every 30 minutes
export const revalidate = 1800 // 30 minutes

export const metadata: Metadata = {
  title: 'Explore Public Playbooks | Playbook Builder',
  description: 'Discover and learn from public playbooks, SOPs, and strategic documents created by the community.',
  openGraph: {
    title: 'Explore Public Playbooks',
    description: 'Discover and learn from public playbooks, SOPs, and strategic documents created by the community.',
    type: 'website',
  }
}

interface DocumentPreview {
  id: string
  slug: string | null
  title: string
  description: string | null
  type: string
  updatedAt: Date
  owner: {
    name: string | null
    image: string | null
  } | null
  organization: {
    name: string
  } | null
  _count: {
    collaborations: number
  }
}

async function getPublicDocuments(): Promise<DocumentPreview[]> {
  try {
    const documents = await prisma.document.findMany({
      where: {
        isPublic: true,
        status: 'PUBLISHED',
        slug: { not: null }
      },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        type: true,
        updatedAt: true,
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
        },
        _count: {
          select: {
            collaborations: true
          }
        }
      },
      orderBy: [
        { updatedAt: 'desc' },
        { title: 'asc' }
      ],
      take: 50 // Limit for performance
    })

    return documents
  } catch (error) {
    console.error('Error fetching public documents:', error)
    return []
  }
}

function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    'PLAYBOOK': 'bg-blue-100 text-blue-800',
    'SOP': 'bg-green-100 text-green-800',
    'POLICY': 'bg-purple-100 text-purple-800',
    'STRATEGY': 'bg-orange-100 text-orange-800',
    'WORKSTREAM': 'bg-indigo-100 text-indigo-800',
    default: 'bg-gray-100 text-gray-800'
  }
  return colors[type] || colors.default
}

export default async function ExplorePage() {
  const documents = await getPublicDocuments()

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Explore Public Playbooks
              </h1>
              <p className="text-gray-600 mt-2">
                Discover and learn from {documents.length} public playbooks, SOPs, and strategic documents
              </p>
            </div>
            
            <div className="flex gap-3">
              <Link
                href="/auth/signin"
                className="text-blue-600 hover:text-blue-800 font-medium px-4 py-2"
              >
                Sign In
              </Link>
              <Link
                href="/auth/signup"
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Your Own
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {documents.length === 0 ? (
          // Empty State
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <div className="text-6xl mb-6">📚</div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                No Public Documents Yet
              </h2>
              <p className="text-gray-600 mb-6">
                Be the first to share your playbook with the community!
              </p>
              <Link
                href="/auth/signup"
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors inline-block"
              >
                Create First Playbook
              </Link>
            </div>
          </div>
        ) : (
          // Documents Grid
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.map((doc) => (
              <article
                key={doc.id}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 group"
              >
                {/* Document Header */}
                <div className="flex items-start justify-between mb-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(doc.type)}`}>
                    {doc.type}
                  </span>
                  <div className="text-xs text-gray-500">
                    {doc.updatedAt.toLocaleDateString()}
                  </div>
                </div>

                {/* Document Content */}
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                    <Link href={`/public/${doc.slug}`}>
                      {doc.title}
                    </Link>
                  </h3>
                  
                  {doc.description && (
                    <p className="text-gray-600 text-sm line-clamp-3 mb-3">
                      {doc.description}
                    </p>
                  )}
                </div>

                {/* Author Info */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {doc.owner?.image ? (
                      <img
                        src={doc.owner.image}
                        alt={doc.owner.name || 'Author'}
                        className="w-6 h-6 rounded-full"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center">
                        <span className="text-xs font-medium text-gray-600">
                          {doc.owner?.name?.charAt(0) || '?'}
                        </span>
                      </div>
                    )}
                    <div className="text-sm">
                      <p className="text-gray-900 font-medium">
                        {doc.owner?.name || 'Anonymous'}
                      </p>
                      {doc.organization && (
                        <p className="text-gray-500 text-xs">
                          {doc.organization.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Collaboration Count */}
                  {doc._count.collaborations > 0 && (
                    <div className="text-xs text-gray-500">
                      {doc._count.collaborations} collaborator{doc._count.collaborations !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>

                {/* Read More Link */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <Link
                    href={`/public/${doc.slug}`}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium inline-flex items-center gap-1"
                  >
                    Read Full Document
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Call to Action */}
        <section className="mt-16 bg-white rounded-xl shadow-md p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Ready to Create Your Own?
          </h2>
          <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
            Join our community of professionals creating and sharing playbooks. 
            Transform your business processes into actionable documentation.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/auth/signup"
              className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Get Started Free
            </Link>
            <Link
              href="/dashboard"
              className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              View Dashboard
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center text-gray-600">
            <p>&copy; 2025 Playbook Builder. Empowering teams with actionable documentation.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}