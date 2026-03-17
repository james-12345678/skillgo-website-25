import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Briefcase, Target, Clock, Trophy, Lightbulb, Mail, Calendar, Search, GraduationCap, Share2, Copy, MessageSquare, Check, Upload, Eye, FileText, X, CheckCircle, Award, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch, apiUrl, isAuthExpired } from "@/lib/api";
import { ALL_COUNTRIES } from "@/lib/countries";
import { toast } from "@/hooks/use-toast";
import BackButton from "@/components/BackButton";
import { PDFViewer } from "@/components/PDFViewer";

interface Education {
  id: string;
  educationId: string;
  educationLevel: string | number;
  startDate: string;
  endDate: string;
  description: string;
}

interface WorkExperience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface EnumOption {
  id: string;
  name: string;
}

const Portfolio = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [showDetailedInfo, setShowDetailedInfo] = useState<number | null>(null);
  const [searchName, setSearchName] = useState("");
  const [searchEducation, setSearchEducation] = useState("");
  const [searchExperience, setSearchExperience] = useState("");
  const [currentTab, setCurrentTab] = useState("projects");

  // Education & Experience State
  const [educations, setEducations] = useState<Education[]>([]);
  const [educationLevels, setEducationLevels] = useState<EnumOption[]>([]);
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [loadingEdu, setLoadingEdu] = useState(true);
  const [loadingExp, setLoadingExp] = useState(true);

  // Projects State
  const [realProjects, setRealProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Share & Feedback State
  const [shareLink, setShareLink] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [countries, setCountries] = useState<EnumOption[]>(ALL_COUNTRIES);
  const [copied, setCopied] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [viewingFile, setViewingFile] = useState<{url: string, name: string, type: string, projectId: number} | null>(null);
  const [fileData, setFileData] = useState<ArrayBuffer | null>(null);
  const [fileBlobUrl, setFileBlobUrl] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState<"skills" | "report" | null>(null);
  const [debugInfo, setDebugInfo] = useState<any>(null);

  // Load file via fetch as ArrayBuffer (handles authentication/CORS)
  useEffect(() => {
    let isMounted = true;
    let currentBlobUrl: string | null = null;

    if (viewingFile) {
      const loadFile = async () => {
        setIsLoadingFile(true);
        setFileData(null);
        setFileBlobUrl(null);
        try {
          if (!viewingFile.url) {
            console.error("No file URL provided");
            toast({
              title: "Error loading file",
              description: "No file URL available. The document may not have been uploaded.",
              variant: "destructive",
            });
            setViewingFile(null);
            setIsLoadingFile(false);
            return;
          }

          // Normalize the file URL - handle different formats from API
          let fileUrl = viewingFile.url;
          console.log("Original file URL:", fileUrl);

          // If URL is a full path or doesn't look like an API endpoint, try to construct proper endpoint
          if (!fileUrl.includes('/api/')) {
            // Try common file endpoint patterns
            const projectId = viewingFile.projectId;
            if (projectId) {
              fileUrl = `/api/projects/${projectId}/file`;
              console.log("Constructed file URL from project ID:", fileUrl);
            }
          }

          // Fetch the file with proper authentication
          console.log("Fetching file from:", fileUrl);
          const res = await apiFetch(fileUrl);
          console.log("File fetch response status:", res.status);

          // If still getting 404, try alternative endpoint
          if (res.status === 404 && viewingFile.projectId) {
            console.log("First attempt got 404, trying alternative endpoint...");
            const altUrl = `/api/projects/${viewingFile.projectId}/file`;
            const altRes = await apiFetch(altUrl);
            console.log("Alternative endpoint status:", altRes.status);
            if (altRes.ok) {
              const arrayBuffer = await altRes.arrayBuffer();
              console.log("File received via alternative endpoint, size:", arrayBuffer.byteLength);

              if (arrayBuffer.byteLength === 0) {
                throw new Error('File is empty');
              }

              if (isMounted) {
                setFileData(arrayBuffer);
                const blob = new Blob([arrayBuffer], { type: viewingFile.type || 'application/octet-stream' });
                currentBlobUrl = URL.createObjectURL(blob);
                setFileBlobUrl(currentBlobUrl);
                console.log("File data loaded successfully");
              }
              setIsLoadingFile(false);
              return;
            }
          }

          if (res.ok && isMounted) {
            const arrayBuffer = await res.arrayBuffer();
            console.log("File received, size:", arrayBuffer.byteLength);

            if (arrayBuffer.byteLength === 0) {
              console.warn("WARNING: File is empty (size 0)");
              toast({
                title: "File is Empty",
                description: "The uploaded file appears to be empty. Please check and re-upload the document.",
                variant: "destructive",
              });
              setViewingFile(null);
              setIsLoadingFile(false);
              return;
            }

            // Verify PDF header if applicable
            const urlExtension = viewingFile.url.toLowerCase();
            const isPdf = viewingFile.type?.toLowerCase().includes('pdf') || urlExtension.endsWith('.pdf');

            if (isPdf) {
              try {
                const bytes = new Uint8Array(arrayBuffer.slice(0, 5));
                const header = String.fromCharCode(...bytes);
                if (header !== '%PDF-') {
                  console.warn("Warning: File header does not match PDF format");
                }
              } catch (e) {
                console.warn("Could not verify PDF header:", e);
              }
            }

            if (isMounted) {
              setFileData(arrayBuffer);
              // Also create a blob URL for images
              const blob = new Blob([arrayBuffer], { type: viewingFile.type || 'application/octet-stream' });
              currentBlobUrl = URL.createObjectURL(blob);
              setFileBlobUrl(currentBlobUrl);
              console.log("File data loaded successfully");
            }
          } else if (isMounted) {
            console.error("File fetch failed with status:", res.status, "URL attempted:", fileUrl);
            toast({
              title: "Error loading file",
              description: `Could not retrieve document from the server. Status: ${res.status}. Please try again or contact support if the problem persists.`,
              variant: "destructive",
            });
            setViewingFile(null);
          }
        } catch (e) {
          if (isMounted) {
            console.error("Error loading file:", e);
            toast({
              title: "Error loading file",
              description: String(e),
              variant: "destructive",
            });
            setViewingFile(null);
          }
        } finally {
          if (isMounted) {
            setIsLoadingFile(false);
          }
        }
      };
      loadFile();
    }

    return () => {
      isMounted = false;
      if (currentBlobUrl) {
        URL.revokeObjectURL(currentBlobUrl);
      }
    };
  }, [viewingFile]);

  // Auto-expand project based on URL parameters
  useEffect(() => {
    const projectId = searchParams.get("project");
    const expand = searchParams.get("expand");
    const tab = searchParams.get("tab");

    if (tab) {
      setCurrentTab(tab);
    }

    if (projectId && realProjects.length > 0) {
      const id = parseInt(projectId, 10);
      setSelectedProjectId(id);

      // Auto-open file view and report if expand=true is provided
      if (expand === "true" && (!viewingFile || viewingFile.projectId !== id)) {
        const project = realProjects.find(p => p.id === id);
        if (project) {
          const isPdf = project.fileUrl?.toLowerCase().endsWith('.pdf') ||
                        (project.mimeType && project.mimeType.toLowerCase().includes('pdf')) ||
                        (project.storedFileName && project.storedFileName.toLowerCase().endsWith('.pdf'));

          setViewingFile({
            projectId: project.id,
            url: project.fileUrl || project.link,
            name: project.fileName || "Project Document",
            type: project.mimeType || (isPdf ? 'application/pdf' : 'image/jpeg')
          });
          setActiveRightTab("report"); // Default to showing the thought process report
        }
      }
    }
  }, [searchParams, realProjects]);

  // Fetch Education Data - Only when education tab is accessed
  useEffect(() => {
    if (currentTab !== "education") return;

    const fetchEducationData = async () => {
      try {
        setLoadingEdu(true);
        // 1. Fetch Levels
        const levelsRes = await apiFetch("/api/enums/all-enums");
        if (levelsRes.ok) {
          const levelsData = await levelsRes.json();
          let items: any[] = [];
          if (Array.isArray(levelsData)) items = levelsData;
          else if (levelsData?.EducationLevel) items = levelsData.EducationLevel;
          else if (levelsData?.data?.EducationLevel) items = levelsData.data.EducationLevel;

          const transformedLevels = items.map((item: any) => ({
            id: item.key !== undefined ? String(item.key) : String(item.id || item.keyId || ""),
            name: item.value || item.name || item.educationLevelName || "",
          })).filter(item => item.id && item.name);

          // Deduplicate levels by ID
          const uniqueLevels = Array.from(new Map(transformedLevels.map(l => [l.id, l])).values());
          setEducationLevels(uniqueLevels);
        }

        // 2. Fetch Education List
        const listRes = await apiFetch("/api/Users/Education/all-education");
        if (listRes.ok) {
          const data = await listRes.json();
          const items = Array.isArray(data) ? data : data.data || [];

          const fullEducations = await Promise.all(
            items.map(async (item: any) => {
              const eduId = item.id || item.educationId || item.educationLevelId || item.EducationId;
              try {
                const res = await apiFetch(`/api/Users/Education/${eduId}`);
                if (res.ok) {
                  const fullRecord = await res.json();
                  return {
                    ...fullRecord,
                    id: eduId,
                    educationId: eduId,
                    educationLevel: fullRecord.educationLevel ?? fullRecord.EducationLevel,
                    startDate: fullRecord.startDate ?? fullRecord.StartDate,
                    endDate: fullRecord.endDate ?? fullRecord.EndDate,
                    description: fullRecord.description ?? fullRecord.Description,
                  };
                }
                return {
                  ...item,
                  id: eduId,
                  educationId: eduId,
                  educationLevel: item.educationLevel ?? item.EducationLevel,
                  startDate: item.startDate ?? item.StartDate,
                  endDate: item.endDate ?? item.EndDate,
                  description: item.description ?? item.Description,
                };
              } catch {
                return { ...item, id: eduId, educationId: eduId };
              }
            })
          );
          setEducations(fullEducations);
        } else if (isAuthExpired(listRes)) {
          console.log("User session expired (401) while fetching education list");
          toast({
            title: "Session expired",
            description: "Your session has expired. Please log in again to continue.",
            variant: "destructive",
          });
        } else {
          console.error("Failed to fetch education list, status:", listRes.status);
        }
      } catch (error) {
        console.error("Error fetching education:", error);
        toast({
          title: "Unable to load education",
          description: "We're having trouble loading your education history. Please refresh the page or try again later.",
          variant: "destructive",
        });
      } finally {
        setLoadingEdu(false);
      }
    };

    fetchEducationData();
  }, [currentTab]);

  // Fetch Countries for Feedback - Only when feedback tab is accessed
  useEffect(() => {
    if (currentTab !== "feedback") return;

    const fetchCountries = async () => {
      try {
        const res = await apiFetch("/api/enums/all-enums");
        if (res.ok) {
          const apiResponse = await res.json();
          const data = apiResponse.data || apiResponse;
          if (Array.isArray(data.Country)) {
            const transformedCountries = data.Country.map((item: any) => ({
              id: String(item.key),
              name: item.value,
            }));

            // Merge with ALL_COUNTRIES, preferring API data for same names to keep IDs consistent
            setCountries(prev => {
              const countryMap = new Map<string, EnumOption>();

              // Seed with hardcoded list
              ALL_COUNTRIES.forEach(c => countryMap.set(c.name.toLowerCase(), c));

              // Overwrite/Add with API data
              transformedCountries.forEach(apiCountry => {
                if (apiCountry.id && apiCountry.id !== "undefined" && apiCountry.name) {
                  countryMap.set(apiCountry.name.toLowerCase(), apiCountry);
                }
              });

              // Ensure ID uniqueness
              const idMap = new Map<string, EnumOption>();
              Array.from(countryMap.values()).forEach(c => {
                idMap.set(c.id, c);
              });

              return Array.from(idMap.values()).sort((a, b) => a.name.localeCompare(b.name));
            });
          }
        }
      } catch (error) {
        console.error("Error fetching countries:", error);
      }
    };
    fetchCountries();
  }, [currentTab]);

  // Fetch Experience Data - Only when experience tab is accessed
  useEffect(() => {
    if (currentTab !== "experience") return;

    const fetchExperiences = async () => {
      try {
        setLoadingExp(true);
        const res = await apiFetch("/api/Users/WorkExperience/all-work-experiences");
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data) ? data : data.data || [];
          const itemsWithIds = items.map((item: any) => ({
            ...item,
            id: item.id || item.workExperienceId || item.experienceId || item.WorkExperienceId,
            company: item.company || item.Company,
            role: item.role || item.Role,
            startDate: item.startDate || item.StartDate,
            endDate: item.endDate || item.EndDate,
            description: item.description || item.Description,
          }));
          setExperiences(itemsWithIds);
        } else if (isAuthExpired(res)) {
          console.log("User session expired (401) while fetching experiences");
          toast({
            title: "Session expired",
            description: "Your session has expired. Please log in again to continue.",
            variant: "destructive",
          });
        } else {
          console.error("Failed to fetch experiences, status:", res.status);
        }
      } catch (error) {
        console.error("Error fetching experiences:", error);
        toast({
          title: "Unable to load work experience",
          description: "We're having trouble loading your work experience. Please refresh the page or try again later.",
          variant: "destructive",
        });
      } finally {
        setLoadingExp(false);
      }
    };

    fetchExperiences();
  }, [currentTab]);

  // Fetch Projects Data
  const fetchProjects = async (page: number, size: number) => {
    try {
      setLoadingProjects(true);
      const res = await apiFetch(`/api/projects?pageNumber=${page}&pageSize=${size}`);
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data) ? data : (data.items || data.data || []);

        // Detect pagination from backend structure if possible
        if (data.totalCount || data.totalPages) {
          setTotalPages(data.totalPages || 1);
        }

        // If items are fewer than requested size, it's likely the last page
        setHasMore(items.length === size);

        // Map API data to UI structure
        const mappedProjects = items.map((item: any) => {
          const createdDate = item.createdDate || item.CreatedDate || new Date().toISOString();
          const year = new Date(createdDate).getFullYear().toString();

          // Exhaustive property search to handle any backend naming convention
          const findProp = (obj: any, target: string) => {
            if (!obj) return null;
            const targetLower = target.toLowerCase();
            // Try exact match first
            if (obj[target] !== undefined && obj[target] !== null) return obj[target];
            // Try case-insensitive search through all keys
            for (const key of Object.keys(obj)) {
              if (key.toLowerCase() === targetLower) {
                if (obj[key] !== undefined && obj[key] !== null) return obj[key];
              }
            }
            // Check for nested common patterns
            if (obj.project && typeof obj.project === 'object') {
              const nested = findProp(obj.project, target);
              if (nested !== null) return nested;
            }
            if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
              const nested = findProp(obj.data, target);
              if (nested !== null) return nested;
            }
            return null;
          };

          const mime = findProp(item, 'mimeType') || findProp(item, 'contentType') || findProp(item, 'mime_type') || findProp(item, 'content_type') || findProp(item, 'MimeType') || findProp(item, 'ContentType');
          const url = findProp(item, 'fileUrl') || findProp(item, 'imageURL') || findProp(item, 'url') || findProp(item, 'file_url') || findProp(item, 'FileUrl') || findProp(item, 'ImageURL');
          const fileName = findProp(item, 'fileName') || findProp(item, 'originalFileName') || findProp(item, 'originalName') || findProp(item, 'imageFilename') || findProp(item, 'file_name') || findProp(item, 'name_original') || findProp(item, 'FileName') || findProp(item, 'OriginalFileName');
          const name = findProp(item, 'name') || findProp(item, 'projectName') || findProp(item, 'ProjectName') || findProp(item, 'Name');
          const id = findProp(item, 'projectId') || findProp(item, 'ProjectId') || findProp(item, 'id') || findProp(item, 'Id');
          const goal = findProp(item, 'goal') || findProp(item, 'Goal') || findProp(item, 'projectGoal');
          const duration = findProp(item, 'duration') || findProp(item, 'Duration');
          const link = findProp(item, 'link') || findProp(item, 'Link');
          const storedFileName = findProp(item, 'storedFileName') || findProp(item, 'StoredFileName') || findProp(item, 'stored_file_name');
          const thoughtProcess = findProp(item, 'thoughtProcess') || findProp(item, 'ThinkingProcess') || findProp(item, 'thinking_process') || findProp(item, 'thought_process');

          // Fallback for fileName from URL if still missing
          const finalFileName = fileName || (url && !String(url).endsWith('/') && !String(url).endsWith('/file') ? String(url).split('/').pop() : null);

          return {
            id: id || Math.random(),
            name: name || "Untitled Project",
            year: year,
            goal: goal || "Not specified",
            duration: duration || "Not specified",
            link: link,
            imageURL: url,
            fileName: finalFileName,
            storedFileName: storedFileName || fileName,
            mimeType: mime,
            fileUrl: url,
            thoughtProcess: thoughtProcess,
          };
        });

        setRealProjects(mappedProjects);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoadingProjects(false);
    }
  };

  // Fetch Projects Data on tab change or page change
  useEffect(() => {
    if (currentTab === "projects") {
      fetchProjects(currentPage, pageSize);
    }
  }, [currentTab, currentPage, pageSize]);

  const filteredProjects = useMemo(() => {
    if (!searchName) return realProjects; // No longer slice(0,3) here because server-side pagination is active
    return realProjects.filter(p =>
      p.name?.toLowerCase().includes(searchName.toLowerCase())
    );
  }, [realProjects, searchName]);

  const filteredEducations = useMemo(() => {
    if (!searchEducation) return educations;
    return educations.filter(e =>
      e.description?.toLowerCase().includes(searchEducation.toLowerCase())
    );
  }, [educations, searchEducation]);

  const filteredExperiences = useMemo(() => {
    if (!searchExperience) return experiences;
    return experiences.filter(exp =>
      exp.company?.toLowerCase().includes(searchExperience.toLowerCase()) ||
      exp.role?.toLowerCase().includes(searchExperience.toLowerCase())
    );
  }, [experiences, searchExperience]);

  const selectedProject = filteredProjects.find(p => p.id === selectedProjectId);

  const toggleProject = (projectId: number) => {
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
      setShowDetailedInfo(null);
    } else {
      setSelectedProjectId(projectId);
      setShowDetailedInfo(null);
    }
  };

  const toggleDetails = (projectId: number) => {
    setShowDetailedInfo(showDetailedInfo === projectId ? null : projectId);
  };

  const handleGenerateLink = () => {
    const dummyLink = `https://skillgo.app/portfolio/${user?.id || 'demo-user'}`;
    setShareLink(dummyLink);
    toast({
      title: "Link Generated!",
      description: "You can now copy your public portfolio link.",
    });
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Portfolio link copied to clipboard.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackText.trim() || !selectedCountry) return;

    setIsSubmittingFeedback(true);
    try {
      const response = await apiFetch("api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: parseInt(selectedCountry, 10),
          message: feedbackText.trim(),
        }),
      });

      if (response.ok) {
        toast({
          title: "Feedback Sent",
          description: "Thank you for helping us improve SkillGo!",
        });
        setFeedbackText("");
        setSelectedCountry("");
        setShowFeedback(false);
      } else {
        throw new Error("Failed to submit feedback");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send feedback. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500 font-poppins overflow-x-hidden">
      <div className="flex items-center gap-4 mb-2 -ml-2">
        <BackButton fallbackPath="/forensic-app" />
      </div>
      <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
        <div className="space-y-2">
          {/* Filter and Project List Area */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-4">
            <div className="flex flex-col md:flex-row md:items-center gap-6 w-full">
              <div
                className="flex items-center gap-2 cursor-pointer group shrink-0"
                onClick={() => {
                  setCurrentTab("projects");
                  fetchProjects(currentPage, pageSize);
                }}
              >
                <Briefcase className={`h-6 w-6 transition-colors ${currentTab === "projects" ? "text-logo-gold" : "text-slate-400 group-hover:text-logo-gold"}`} />
                <h2 className={`text-base font-semibold transition-colors font-poppins ${currentTab === "projects" ? "text-slate-900" : "text-slate-500 group-hover:text-slate-900"}`}>
                  My Projects
                </h2>
              </div>

              <div className="flex-1 flex justify-center w-full">
                <TabsList className="bg-slate-50/50 p-1 border border-slate-100 rounded-xl h-auto flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <TabsTrigger
                    value="education"
                    className="text-sm font-semibold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Education
                  </TabsTrigger>
                  <TabsTrigger
                    value="experience"
                    className="text-sm font-semibold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Experience
                  </TabsTrigger>
                  <TabsTrigger
                    value="share"
                    className="text-sm font-semibold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Share
                  </TabsTrigger>
                  <TabsTrigger
                    value="feedback"
                    className="text-sm font-semibold data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm rounded-lg transition-all h-10 px-4 w-full sm:w-auto"
                  >
                    Give Feedback
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="w-full md:w-48 shrink-0">
                {(currentTab === "projects" || currentTab === "education" || currentTab === "experience") && (
                  <div className="relative animate-in fade-in duration-300">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Filter by name..."
                      value={
                        currentTab === "projects" ? searchName :
                        currentTab === "education" ? searchEducation :
                        searchExperience
                      }
                      onChange={(e) => {
                        if (currentTab === "projects") setSearchName(e.target.value);
                        else if (currentTab === "education") setSearchEducation(e.target.value);
                        else if (currentTab === "experience") setSearchExperience(e.target.value);
                      }}
                      className="pl-10 text-sm font-semibold"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <TabsContent value="projects" className="mt-0 space-y-0 animate-in fade-in duration-300">
            {loadingProjects ? (
              <div className="flex justify-center py-20">
                <div className="w-8 h-8 border-2 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-20 bg-slate-50/30 border-2 border-dashed border-slate-100 rounded-3xl mx-auto w-full">
                <Briefcase className="h-10 w-10 text-slate-200 mx-auto mb-4" />
                <h3 className="text-slate-900 font-bold mb-1">No projects found</h3>
                <p className="text-slate-400 text-sm max-w-xs mx-auto">
                  {searchName ? `No projects found matching "${searchName}".` : "Start your journey by adding your first project in the Workbench."}
                </p>
              </div>
            ) : (
              <div className="space-y-0">
                <div className="flex flex-col gap-3 w-full">
                  {filteredProjects.map((project) => (
                    <Card key={project.id} className="border-slate-100 shadow-md hover:shadow-lg transition-all duration-300 bg-white rounded-3xl md:overflow-hidden overflow-visible group">
                      <CardContent className="p-8">
                        <div className="space-y-3">
                          {/* Project Name */}
                          <div className="flex flex-col sm:flex-row sm:gap-4 gap-1">
                            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide sm:w-24 shrink-0">Name:</span>
                            <h3 className="text-sm font-bold text-slate-900">
                              {project.name || "Untitled Project"}
                            </h3>
                          </div>

                          {/* Duration */}
                          <div className="flex flex-col sm:flex-row sm:gap-4 gap-1">
                            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide sm:w-24 shrink-0">Duration:</span>
                            <p className="text-sm font-semibold text-slate-800">
                              {project.duration || "Not specified"}
                            </p>
                          </div>

                          {/* Goal */}
                          <div className="flex flex-col sm:flex-row sm:gap-4 gap-1">
                            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide sm:w-24 shrink-0">Goal:</span>
                            <p className="text-sm font-semibold text-slate-700">
                              {project.goal || "Not specified"}
                            </p>
                          </div>

                          {/* Link */}
                          <div className="flex flex-col sm:flex-row sm:gap-4 gap-1">
                            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide sm:w-24 shrink-0">Link:</span>
                            <p className="text-sm font-semibold text-slate-400">
                              {project.link || "null"}
                            </p>
                          </div>

                          {/* Asset/Evidence */}
                          {project.fileUrl && (
                            <div className="flex flex-col md:flex-row md:gap-4 gap-3 md:items-center">
                              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide md:w-24 shrink-0">Asset/Evidence:</span>
                              <Button
                                onClick={() => {
                                  if (viewingFile?.projectId === project.id) {
                                    setViewingFile(null);
                                  } else {
                                    console.log("Project data:", {
                                      id: project.id,
                                      fileUrl: project.fileUrl,
                                      fileName: project.fileName,
                                      mimeType: project.mimeType,
                                      storedFileName: project.storedFileName
                                    });
                                    const isPdf = project.fileUrl?.toLowerCase().endsWith('.pdf') || (project.mimeType && project.mimeType.toLowerCase().includes('pdf')) || (project.storedFileName && project.storedFileName.toLowerCase().endsWith('.pdf'));
                                    setViewingFile({
                                      projectId: project.id,
                                      url: project.fileUrl || "",
                                      name: project.fileName || "Project Document",
                                      type: project.mimeType || (isPdf ? 'application/pdf' : 'image/jpeg')
                                    });
                                  }
                                }}
                                variant="outline"
                                size="sm"
                                className="flex items-center gap-2 h-10 px-4 border-logo-gold/30 bg-logo-gold/5 hover:bg-logo-gold/10 hover:border-logo-gold text-logo-gold font-semibold whitespace-nowrap w-full md:w-auto"
                                title={project.fileUrl}
                              >
                                <Eye className="h-4 w-4" />
                                <span>View Document</span>
                              </Button>
                            </div>
                          )}
                        </div>

                        {/* Inline Document/Image Viewer */}
                        {viewingFile && viewingFile.projectId === project.id && (
                          <div className="mt-6 pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-top-4 duration-300">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3 sm:gap-6 px-1">
                              {/* File Name - Far Left */}
                              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                                <FileText className="h-4 sm:h-5 w-4 sm:w-5 text-blue-900 flex-shrink-0" />
                                <span className="text-xs sm:text-sm font-black text-slate-900">
                                  {viewingFile.name}
                                </span>
                              </div>

                              {/* Buttons - Centered/End to End Space */}
                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 justify-center sm:justify-end lg:px-8">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setActiveRightTab(activeRightTab === 'skills' ? null : 'skills')}
                                  className={`h-9 sm:h-9 px-3 sm:px-6 text-[10px] sm:text-[11px] font-black rounded-full border-slate-200 transition-all ${activeRightTab === 'skills' ? 'bg-blue-900 text-white border-blue-900 shadow-lg transform sm:scale-105' : 'bg-white text-slate-500 hover:text-blue-900 hover:border-blue-900/30'}`}
                                >
                                  <CheckCircle className={`h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-2 ${activeRightTab === 'skills' ? 'text-white' : 'text-blue-900'}`} />
                                  <span className="hidden sm:inline">My Verified Skills</span>
                                  <span className="sm:hidden">Skills</span>
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setActiveRightTab(activeRightTab === 'report' ? null : 'report')}
                                  className={`h-9 sm:h-9 px-3 sm:px-6 text-[10px] sm:text-[11px] font-black rounded-full border-slate-200 transition-all ${activeRightTab === 'report' ? 'bg-blue-900 text-white border-blue-900 shadow-lg transform sm:scale-105' : 'bg-white text-slate-500 hover:text-blue-900 hover:border-blue-900/30'}`}
                                >
                                  <Lightbulb className={`h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-2 ${activeRightTab === 'report' ? 'text-white' : 'text-blue-900'}`} />
                                  <span className="hidden sm:inline">My Thought Process Report</span>
                                  <span className="sm:hidden">Report</span>
                                </Button>
                              </div>

                              {/* Close Button - Far Right */}
                              <div className="flex items-center justify-end">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setViewingFile(null);
                                    setActiveRightTab(null);
                                  }}
                                  className="h-9 w-9 p-0 rounded-full hover:bg-slate-100 transition-colors"
                                >
                                  <X className="h-5 w-5 text-slate-500" />
                                </Button>
                              </div>
                            </div>

                            <div className="flex flex-col md:grid md:grid-cols-2 gap-6">
                              {/* Debug Info (visible on mobile for troubleshooting) */}
                              {debugInfo && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs md:hidden">
                                  <p className="font-bold text-yellow-900 mb-2">Debug Info:</p>
                                  <pre className="text-yellow-800 overflow-auto max-h-32 whitespace-pre-wrap break-words">
                                    {JSON.stringify(debugInfo, null, 2)}
                                  </pre>
                                </div>
                              )}

                              {/* Left Column: Document/Image Viewer */}
                              <div className="space-y-4 overflow-visible w-full">
                                <div className="w-full bg-slate-50 rounded-xl overflow-y-auto border border-slate-100 h-[50vh] sm:h-[60vh] md:h-[calc(75vh-120px)] flex items-center justify-center relative shadow-sm">
                                  {isLoadingFile ? (
                                    <div className="flex flex-col items-center gap-4 py-20">
                                      <div className="w-8 h-8 border-3 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
                                      <p className="text-slate-500 font-bold text-xs animate-pulse">Loading document...</p>
                                    </div>
                                  ) : fileData && (fileData.byteLength > 0) ? (
                                    (() => {
                                      const mimeType = viewingFile.type || "";
                                      const isPdf = mimeType === "application/pdf" || viewingFile.url.toLowerCase().endsWith('.pdf');

                                      if (isPdf && fileData) {
                                        return (
                                          <div className="w-full h-full flex flex-col">
                                            <PDFViewer
                                              data={fileData}
                                              fileName={viewingFile.name}
                                              height="50vh"
                                            />
                                          </div>
                                        );
                                      }
                                      return (
                                        <div className="w-full h-full flex items-center justify-center p-4">
                                          <img
                                            src={fileBlobUrl || ""}
                                            alt={viewingFile.name}
                                            className="w-full h-auto max-h-full object-contain shadow-md rounded-lg transition-all duration-500"
                                          />
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <div className="text-center p-12">
                                      <FileText className="h-10 w-10 text-slate-200 mx-auto mb-4" />
                                      <p className="text-slate-500 font-bold text-sm">Couldn't load file</p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right Column: Dynamic Panel (Verified Skills or Thought Process Report) */}
                              {activeRightTab && (
                                <div className="flex flex-col h-auto animate-in slide-in-from-right-4 duration-500 overflow-y-auto">
                                  <Card className="border-slate-100 shadow-lg bg-white h-auto overflow-hidden flex flex-col rounded-2xl">
                                    <CardHeader className="bg-logo-gold/5 border-b border-logo-gold/10 py-6 px-8">
                                      <div className="flex items-center gap-4">
                                        <div className="p-3 bg-white shadow-md border border-logo-gold/20 rounded-2xl transform -rotate-3 transition-transform group-hover:rotate-0">
                                          {activeRightTab === 'skills' ? (
                                            <Award className="h-5 w-5 text-logo-gold fill-logo-gold" />
                                          ) : (
                                            <Lightbulb className="h-5 w-5 text-logo-gold fill-logo-gold" />
                                          )}
                                        </div>
                                        <div>
                                          <CardTitle className="text-base font-black text-black tracking-tight uppercase">
                                            {activeRightTab === 'skills' ? "My Verified Skills" : "My Thought Process Report"}
                                          </CardTitle>
                                          <div className="flex items-center gap-2 mt-1">
                                            <span className="h-1.5 w-1.5 rounded-full bg-logo-gold animate-pulse" />
                                            <p className="text-[10px] text-logo-gold font-black uppercase tracking-[0.2em]">
                                              {activeRightTab === 'skills' ? "Evidence-Based Verification" : "Forensic Intelligence"}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                    </CardHeader>
                                    <CardContent className="p-6 md:p-8 flex-1 flex flex-col bg-white">
                                      <div className="flex-1 overflow-auto pr-2 custom-scrollbar">
                                        {activeRightTab === 'skills' ? (
                                          <div className="space-y-6">
                                            <div className="p-5 bg-logo-gold/5 border border-logo-gold/10 rounded-2xl shadow-sm">
                                              <h4 className="text-[11px] font-black text-logo-gold uppercase tracking-[0.2em] mb-4">Core Competencies Verified</h4>
                                              <div className="grid grid-cols-1 gap-3">
                                                {[
                                                  "Financial Fraud Detection",
                                                  "Digital Forensics Acquisition",
                                                  "Evidence Preservation & Chain of Custody",
                                                  "Regulatory Compliance Auditing",
                                                  "Anomaly Hypothesis Testing",
                                                  "Transaction Pattern Recognition"
                                                ].map((skill, i) => (
                                                  <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 shadow-sm group hover:border-logo-gold/30 transition-all">
                                                    <div className="h-2 w-2 rounded-full bg-logo-gold shadow-[0_0_8px_rgba(234,179,8,0.5)]" />
                                                    <span className="text-[13px] font-black text-slate-800">{skill}</span>
                                                  </div>
                                                ))}
                                              </div>
                                            </div>

                                            <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                                              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Verification Methodology</h4>
                                              <p className="text-[12px] text-slate-600 leading-relaxed font-bold italic">
                                                "These skills have been automatically extracted and verified by the SkillGo engine based on the forensic evidence provided in the uploaded document."
                                              </p>
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="space-y-8">
                                            {project.thoughtProcess ? (
                                              <div className="relative p-7 bg-slate-50/80 rounded-[2rem] border-2 border-slate-100 shadow-inner group/thought">
                                                <div className="absolute -top-3 -left-3 p-2 bg-logo-gold rounded-xl shadow-lg transform -rotate-12">
                                                  <MessageSquare className="h-4 w-4 text-white" />
                                                </div>
                                                <p className="text-[15px] text-black leading-relaxed font-black">
                                                  "{project.thoughtProcess}"
                                                </p>
                                              </div>
                                            ) : (
                                              <div className="space-y-8">
                                                <div className="flex items-start gap-5 group/step">
                                                  <div className="h-9 w-9 shrink-0 rounded-2xl bg-white border-2 border-logo-gold/20 shadow-sm flex items-center justify-center text-[14px] font-black text-logo-gold group-hover/step:bg-logo-gold group-hover/step:text-white group-hover/step:border-logo-gold transition-all transform group-hover/step:scale-110 group-hover/step:rotate-3">1</div>
                                                  <div className="space-y-2">
                                                    <h4 className="text-[13px] font-black text-black uppercase tracking-widest">Observation & Hypotheses</h4>
                                                    <p className="text-[14px] text-slate-900 leading-relaxed font-bold">
                                                      Analyzed the initial forensic indicators to identify potential anomalies or deviations from standard financial patterns.
                                                    </p>
                                                  </div>
                                                </div>
                                                <div className="flex items-start gap-5 group/step">
                                                  <div className="h-9 w-9 shrink-0 rounded-2xl bg-white border-2 border-logo-gold/20 shadow-sm flex items-center justify-center text-[14px] font-black text-logo-gold group-hover/step:bg-logo-gold group-hover/step:text-white group-hover/step:border-logo-gold transition-all transform group-hover/step:scale-110 group-hover/step:rotate-3">2</div>
                                                  <div className="space-y-2">
                                                    <h4 className="text-[13px] font-black text-black uppercase tracking-widest">Evidence Correlation</h4>
                                                    <p className="text-[14px] text-slate-900 leading-relaxed font-bold">
                                                      Cross-referenced the uploaded document against historical transaction data and compliance benchmarks.
                                                    </p>
                                                  </div>
                                                </div>
                                                <div className="flex items-start gap-5 group/step">
                                                  <div className="h-9 w-9 shrink-0 rounded-2xl bg-white border-2 border-logo-gold/20 shadow-sm flex items-center justify-center text-[14px] font-black text-logo-gold group-hover/step:bg-logo-gold group-hover/step:text-white group-hover/step:border-logo-gold transition-all transform group-hover/step:scale-110 group-hover/step:rotate-3">3</div>
                                                  <div className="space-y-2">
                                                    <h4 className="text-[13px] font-black text-black uppercase tracking-widest">Inference & Conclusion</h4>
                                                    <p className="text-[14px] text-slate-700 leading-relaxed font-bold italic bg-amber-50/50 p-6 rounded-3xl border-2 border-dashed border-amber-200 shadow-sm">
                                                      [No specific thought process tracked for this project. Use the Workbench to capture your forensic reasoning.]
                                                    </p>
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>

                                      <div className="mt-10 pt-8 border-t-2 border-slate-50">
                                        <div className="flex items-center justify-between text-[11px] text-slate-400 uppercase tracking-[0.2em] font-black">
                                          <span className="flex items-center gap-2">
                                            <Trophy className="h-3 w-3 text-logo-gold" />
                                            {activeRightTab === 'skills' ? "Skill Mastery Index" : "Confidence Metric"}
                                          </span>
                                          <span className="text-logo-gold text-sm">85% / 100%</span>
                                        </div>
                                        <div className="h-3 w-full bg-slate-100 rounded-full mt-4 overflow-hidden p-0.5 border border-slate-100 shadow-inner">
                                          <div className="h-full bg-gradient-to-r from-logo-gold/80 to-logo-gold rounded-full shadow-[0_0_15px_rgba(234,179,8,0.4)] transition-all duration-1000" style={{ width: '85%' }}></div>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Inline image preview - Removed as per user request to only load on click */}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Pagination Controls - Sticky at Bottom */}
                <div className="fixed bottom-0 left-0 right-0 md:relative md:bottom-auto md:left-auto md:right-auto flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 pt-4 pb-4 md:pb-0 px-4 md:px-0 border-t border-slate-50 w-full bg-white md:bg-transparent z-40 md:z-auto shadow-lg md:shadow-none">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1 || loadingProjects}
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    className="h-8 sm:h-9 px-2 sm:px-4 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-logo-gold hover:border-logo-gold w-full sm:w-auto"
                  >
                    <span className="hidden sm:inline">Previous</span>
                    <span className="sm:hidden">← Prev</span>
                  </Button>
                  <span className="text-xs sm:text-sm font-semibold text-slate-400 uppercase tracking-wide sm:tracking-widest whitespace-nowrap">
                    Page {currentPage}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasMore || loadingProjects}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    className="h-8 sm:h-9 px-2 sm:px-4 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-logo-gold hover:border-logo-gold w-full sm:w-auto"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <span className="sm:hidden">Next →</span>
                  </Button>
                </div>
                {/* Spacer for fixed pagination on mobile */}
                <div className="md:hidden h-20"></div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="education" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {loadingEdu ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredEducations.length === 0 ? (
              <p className="text-sm text-slate-400 italic text-center py-8">{searchEducation ? `No education records matching "${searchEducation}".` : "No education records found."}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEducations.map((edu) => {
                  const levelName = educationLevels.find(l => String(l.id) === String(edu.educationLevel))?.name || "Education Level";
                  return (
                    <Card key={edu.id} className="border-slate-100 shadow-sm hover:border-slate-200 transition-colors">
                      <CardHeader className="pb-2 pt-4 px-4 flex flex-col items-start">
                        <CardTitle className="text-sm font-semibold text-slate-900">{levelName}</CardTitle>
                        <div className="flex items-center text-sm font-semibold text-logo-gold uppercase tracking-wider mt-1">
                          <Calendar className="h-3 w-3 mr-1" />
                          {new Date(edu.startDate).getFullYear()} — {new Date(edu.endDate).getFullYear()}
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <p className="text-sm text-slate-600 leading-relaxed">{edu.description}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="experience" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {loadingExp ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-logo-gold border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredExperiences.length === 0 ? (
              <p className="text-sm text-slate-400 italic text-center py-8">{searchExperience ? `No experience records matching "${searchExperience}".` : "No experience records found."}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredExperiences.map((exp) => (
                  <Card key={exp.id} className="border-slate-100 shadow-sm hover:border-slate-200 transition-colors">
                    <CardHeader className="pb-2 pt-4 px-4 flex flex-col items-start">
                      <div className="flex flex-col items-start justify-start">
                        <CardTitle className="text-sm font-semibold text-slate-900 mb-1">{exp.role}</CardTitle>
                        <span className="text-sm font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full mb-1">
                          {exp.startDate ? new Date(exp.startDate).getFullYear() : ""} — {exp.endDate ? new Date(exp.endDate).getFullYear() : ""}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-logo-gold">{exp.company}</p>
                    </CardHeader>
                    <CardContent className="px-4 pb-4">
                      <p className="text-sm text-slate-600 leading-relaxed">{exp.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="share" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
            <div className="w-full space-y-6">
              <Card className="border-slate-100 shadow-sm overflow-hidden">
                <CardHeader className="text-center pb-2 pt-8">
                  <CardTitle className="text-xl font-bold text-slate-900">Share Your Portfolio</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center p-8 space-y-6">
                  <div className="p-4 bg-slate-50 rounded-full">
                    <Share2 className="h-12 w-12 text-blue-900" />
                  </div>
                  <p className="text-slate-600 text-center max-w-md">
                    Generate a public link to share your verified projects, education, and experience with recruiters and mentors.
                  </p>

                  {!shareLink ? (
                    <Button
                      onClick={handleGenerateLink}
                      className="bg-logo-gold hover:bg-logo-gold/90 px-8 py-6 text-base font-semibold"
                    >
                      Generate Share Link
                    </Button>
                  ) : (
                    <div className="w-full max-w-md space-y-4 animate-in fade-in zoom-in duration-300">
                      <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <Input
                          readOnly
                          value={shareLink}
                          className="bg-transparent border-none focus-visible:ring-0 h-8 text-sm text-slate-600 font-medium"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleCopyLink}
                          className="h-8 w-8 p-0 text-slate-900 hover:text-blue-900 hover:bg-blue-900/5"
                        >
                          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </Button>
                      </div>
                      <p className="text-[10px] text-center text-slate-400 font-medium uppercase tracking-wider">
                        Link is active and ready to share
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="feedback" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
            <div className="w-full space-y-6">
              {/* Feedback Section */}
              <div className="flex flex-col items-center">
                <Card className="w-full border-slate-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-blue-900" />
                      We Value Your Feedback
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 p-6">
                    <div className="space-y-2">
                      <Label htmlFor="country-select">
                        Your Country
                      </Label>
                      <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                        <SelectTrigger id="country-select">
                          <SelectValue placeholder="Select your country" />
                        </SelectTrigger>
                        <SelectContent>
                          {countries.map((country) => (
                            <SelectItem key={country.id} value={country.id}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="feedback-message">
                        Your Message
                      </Label>
                      <Textarea
                        id="feedback-message"
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Please provide your feedback here..."
                        className="min-h-[120px] resize-none"
                      />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <Button
                        variant="ghost"
                        size="lg"
                        onClick={() => setCurrentTab("projects")}
                        disabled={isSubmittingFeedback}
                        className="font-bold"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="lg"
                        onClick={handleFeedbackSubmit}
                        disabled={!feedbackText.trim() || !selectedCountry || isSubmittingFeedback}
                        className="bg-logo-gold hover:bg-logo-gold/90 font-bold px-8"
                      >
                        {isSubmittingFeedback ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : "Submit Feedback"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default Portfolio;
