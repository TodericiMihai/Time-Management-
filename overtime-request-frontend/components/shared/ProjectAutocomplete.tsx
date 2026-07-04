'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Building2, AlertCircle } from 'lucide-react';
import { projectsApi } from '@/lib/api/projects';
import { ProjectSummary } from '@/types/project';
import { debounce } from 'lodash';
import { useTranslations } from 'next-intl';

interface ProjectAutocompleteProps {
  value: string;
  onChange: (projectCode: string, projectName: string, projectManagerId: number | null, projectManagerName: string | null) => void;
  userId: number; // Required to fetch user's assigned projects
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

/**
 * Autocomplete component for project selection
 * Shows only projects where the user has an assigned reporting line
 * Follows Single Responsibility Principle - focused on project selection
 * Features:
 * - Real-time search with debouncing
 * - Shows only user's assigned projects (authorization)
 * - Keyboard navigation support
 */
export default function ProjectAutocomplete({
  value,
  onChange,
  userId,
  error,
  disabled = false,
  required = false,
}: ProjectAutocompleteProps) {
  const t = useTranslations('projectAutocomplete');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<ProjectSummary[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [selectedProject, setSelectedProject] = useState<ProjectSummary | null>(null);

  // Load user's assigned projects on mount
  useEffect(() => {
    loadProjects();
  }, [userId]); // Re-load if userId changes

  // Update selected project when value changes
  useEffect(() => {
    if (value && projects.length > 0) {
      const project = projects.find(p => p.projectCode === value);
      setSelectedProject(project || null);
      if (project) {
        setSearchTerm(project.projectCode);
      }
    }
  }, [value, projects]);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      // Load only user's assigned projects (authorization at UI level)
      const assignedProjects = await projectsApi.getUserAssignedProjects(userId);
      setProjects(assignedProjects);
      setFilteredProjects(assignedProjects);

    } catch {
      // Projects failed to load - will show empty state
    } finally {
      setIsLoading(false);
    }
  };

  // Debounced search - simplified without metadata fields
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      if (!term) {
        setFilteredProjects(projects);
        return;
      }

      const filtered = projects.filter(
        (p) =>
          p.projectCode.toLowerCase().includes(term.toLowerCase()) ||
          p.projectDescription.toLowerCase().includes(term.toLowerCase())
      );

      setFilteredProjects(filtered);
    }, 300),
    [projects]
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value;
    setSearchTerm(term);
    setIsOpen(true);
    setSelectedIndex(-1);
    debouncedSearch(term);

    // Clear selection if user types
    if (selectedProject && term !== selectedProject.projectCode) {
      setSelectedProject(null);
      onChange('', '', null, null);
    }
  };

  const handleSelectProject = (project: ProjectSummary) => {
    setSelectedProject(project);
    setSearchTerm(project.projectCode);
    onChange(project.projectCode, project.projectDescription, project.projectManagerId, project.projectManagerName);
    setIsOpen(false);
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredProjects.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && filteredProjects[selectedIndex]) {
          handleSelectProject(filteredProjects[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {t('label')} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={handleSearchChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          placeholder={t('searchPlaceholder')}
          disabled={disabled || isLoading}
          className={`w-full px-4 py-2 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            error ? 'border-red-500' : 'border-gray-300'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        />
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
      </div>

      {/* Selected Project Display - Simplified without metadata */}
      {selectedProject && !isOpen && (
        <div className="mt-2 p-3 bg-pink-50 border border-pink-200 rounded-lg">
          <div className="font-medium text-pink-900">{selectedProject.projectDescription}</div>
          <div className="text-sm text-pink-700 mt-1">
            {t('code')} {selectedProject.projectCode}
          </div>
          {selectedProject.projectManagerName && (
            <div className="text-sm text-pink-700 mt-1">
              PM: {selectedProject.projectManagerName}
            </div>
          )}
        </div>
      )}

      {/* Dropdown - Simplified without metadata */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-base-100 border border-gray-300 rounded-lg shadow-lg max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-gray-500">{t('loading')}</div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              {projects.length === 0
                ? t('noAssignedProjects')
                : t('noMatchingProjects')}
            </div>
          ) : (
            filteredProjects.map((project, index) => (
              <button
                key={project.projectCode}
                type="button"
                onClick={() => handleSelectProject(project)}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors ${
                  index === selectedIndex ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-gray-400" />
                      <span className="font-mono text-sm font-semibold text-pink-500">
                        {project.projectCode}
                      </span>
                    </div>
                    <div className="mt-1 font-medium text-gray-900">
                      {project.projectDescription}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-1 text-sm text-red-600 flex items-center gap-1">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Helper Text */}
      {!error && !selectedProject && (
        <div className="mt-1 text-xs text-gray-500">
          {t('helperText')}
        </div>
      )}
    </div>
  );
}
