/**
 * useRunOfShowExperience - User experience detection hook
 * 
 * Detects user experience level with Run of Show creation and provides
 * personalized guidance based on their history and preferences.
 */

import { useState, useEffect, useMemo } from 'react';
import type { UserProfile } from '@prisma/client';

export enum RunOfShowStartingPath {
  GUIDED = 'GUIDED',
  DIRECT = 'DIRECT',
  CONVERSATIONAL = 'CONVERSATIONAL'
}

export interface UserProfileWithExperience extends UserProfile {
  runOfShowsCreated?: number;
  lastRunOfShowDate?: Date;
  preferredPath?: RunOfShowStartingPath;
  experienceLevel?: 'beginner' | 'intermediate' | 'expert';
}

export interface RunOfShowExperience {
  isFirstTime: boolean;
  experienceLevel: 'beginner' | 'intermediate' | 'expert';
  recommendedPath: RunOfShowStartingPath;
  completedRunOfShows: number;
  userPreferences: {
    prefersGuidedFlow: boolean;
    prefersConversational: boolean;
    industry?: string;
    companySize?: string;
  };
}

export function useRunOfShowExperience(userProfile?: UserProfileWithExperience | null) {
  const [isUpdating, setIsUpdating] = useState(false);

  // Determine experience level based on user history
  const experienceLevel = useMemo(() => {
    if (!userProfile || !userProfile.runOfShowsCreated) {
      return 'beginner';
    }
    
    if (userProfile.runOfShowsCreated === 0) {
      return 'beginner';
    } else if (userProfile.runOfShowsCreated < 3) {
      return 'intermediate';
    } else {
      return 'expert';
    }
  }, [userProfile]);

  // Determine recommended path based on experience and preferences
  const recommendedPath = useMemo(() => {
    if (!userProfile) {
      return RunOfShowStartingPath.GUIDED;
    }

    // Use stored preference if available
    if (userProfile.preferredPath) {
      return userProfile.preferredPath;
    }

    // Recommend based on experience level
    if (experienceLevel === 'beginner') {
      return RunOfShowStartingPath.CONVERSATIONAL; // AI-guided for beginners
    } else if (experienceLevel === 'intermediate') {
      return RunOfShowStartingPath.GUIDED; // Structured guidance
    } else {
      return RunOfShowStartingPath.DIRECT; // Direct building for experts
    }
  }, [userProfile, experienceLevel]);

  // Extract user preferences from profile
  const userPreferences = useMemo(() => {
    const preferences = userProfile?.preferences as any || {};
    
    return {
      prefersGuidedFlow: experienceLevel === 'beginner' || experienceLevel === 'intermediate',
      prefersConversational: experienceLevel === 'beginner',
      industry: preferences.companyIndustry || preferences.industry,
      companySize: preferences.companySize
    };
  }, [userProfile, experienceLevel]);

  // Basic properties expected by EntryPoint component
  const isFirstTimeUser = !userProfile?.runOfShowsCreated || userProfile.runOfShowsCreated === 0;
  const hasExperience = experienceLevel === 'intermediate' || experienceLevel === 'expert';
  const totalCreated = userProfile?.runOfShowsCreated || 0;
  const totalPublished = 0; // Placeholder - would track published Run of Shows
  const preferredPath = recommendedPath;
  const hasCompletedEducational = totalCreated > 0;

  // Actions for updating user preferences
  const actions = {
    updatePreferredPath: async (path: RunOfShowStartingPath) => {
      setIsUpdating(true);
      try {
        // In a real implementation, this would call an API to update user profile
        const response = await fetch('/api/user/run-of-show-preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userProfile?.id,
            preferredPath: path,
            timestamp: new Date()
          })
        });

        if (!response.ok) {
          throw new Error('Failed to update preferred path');
        }

        return await response.json();
      } catch (error) {
        console.error('Error updating preferred path:', error);
        // Fail silently - don't block user flow
      } finally {
        setIsUpdating(false);
      }
    }
  };

  return {
    isFirstTimeUser,
    hasExperience,
    totalCreated,
    totalPublished,
    expertiseLevel: experienceLevel,
    preferredPath,
    hasCompletedEducational,
    actions,
    
    // Legacy properties for backward compatibility
    isFirstTime: isFirstTimeUser,
    experienceLevel,
    recommendedPath,
    completedRunOfShows: totalCreated,
    userPreferences
  };
}

// Helper hook to track and update user experience
export function useUpdateRunOfShowExperience() {
  const [isUpdating, setIsUpdating] = useState(false);

  const updateExperience = async (
    userId: string, 
    path: RunOfShowStartingPath,
    completed: boolean = false
  ) => {
    setIsUpdating(true);
    try {
      // In a real implementation, this would call an API to update user profile
      const response = await fetch('/api/user/run-of-show-experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          path,
          completed,
          timestamp: new Date()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update experience');
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating Run of Show experience:', error);
      // Fail silently - don't block user flow
    } finally {
      setIsUpdating(false);
    }
  };

  return { updateExperience, isUpdating };
}

// Mock function for development - simulates fetching user's Run of Show history
export async function fetchRunOfShowHistory(userId: string) {
  // This would be replaced with actual API call
  return {
    totalCreated: 0,
    lastCreatedDate: null,
    preferredPath: null,
    averageCompletionTime: null,
    templates: []
  };
}

// Helper to determine if user should see educational content
export function shouldShowEducationalContent(experience: RunOfShowExperience): boolean {
  return experience.isFirstTime || experience.experienceLevel === 'beginner';
}

// Helper to get personalized welcome message
export function getWelcomeMessage(experience: RunOfShowExperience): string {
  if (experience.isFirstTime) {
    return "Welcome! Let's create your first Run of Show - a professional process document that rivals $5K+ consulting deliverables.";
  } else if (experience.experienceLevel === 'beginner') {
    return "Welcome back! Ready to create another Run of Show? We'll guide you through each step.";
  } else if (experience.experienceLevel === 'intermediate') {
    return `Great to see you again! You've created ${experience.completedRunOfShows} Run of Shows. Let's build another one.`;
  } else {
    return `Welcome back, expert! With ${experience.completedRunOfShows} Run of Shows created, you know the drill. Let's get started.`;
  }
}