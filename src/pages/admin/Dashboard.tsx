import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { ALL_COUNTRIES } from "@/lib/countries";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Users,
  MessageSquare,
  BookOpen,
  Settings,
  Plus,
  Trash2,
  Pencil,
  Loader2,
  Database,
  LogOut,
  Globe,
  Quote,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface WaitingUser {
  waitingListId: number;
  email: string;
  phoneNumber: string;
  courseId: number;
  course_id?: number;
  courseName?: string;
  CourseName?: string;
  course_name?: string;
}

interface UserFeedback {
  id?: number;
  country: number;
  message: string;
}

interface Course {
  courseId: number;
  name: string;
}

interface RecruiterEye {
  recruiterEyeId: number;
  id?: number;
  name: string;
  overview: string;
}

const AdminDashboard = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [waitingList, setWaitingList] = useState<WaitingUser[]>([]);
  const [feedback, setFeedback] = useState<UserFeedback[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [recruiterEyes, setRecruiterEyes] = useState<RecruiterEye[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("waiting-list");
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [selectedCourse, setSelectedCourse] = useState<string>("all");

  const [waitingListPage, setWaitingListPage] = useState(1);
  const [feedbackPage, setFeedbackPage] = useState(1);
  const [coursesPage, setCoursesPage] = useState(1);
  const [recruiterEyesPage, setRecruiterEyesPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const [hasMoreWaitingList, setHasMoreWaitingList] = useState(true);
  const [hasMoreFeedback, setHasMoreFeedback] = useState(true);

  // Form states for adding/editing courses
  const [newCourse, setNewCourse] = useState({ name: "" });
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Form states for adding/editing recruiter eyes
  const [newRecruiterEye, setNewRecruiterEye] = useState({ name: "", overview: "" });
  const [editingRecruiterEye, setEditingRecruiterEye] = useState<RecruiterEye | null>(null);
  const [isRecruiterEyeDialogOpen, setIsRecruiterEyeDialogOpen] = useState(false);

  const [waitingListCourseMap, setWaitingListCourseMap] = useState<Record<string, string>>({});

  const resolveCourseName = (user: any, coursesList: Course[], map: Record<string, string>): string => {
    if (!user) return "N/A";

    const cid = user.courseId;
    console.log(`[resolveCourseName] Looking up courseId: ${cid}`, { mapKeys: Object.keys(map) });

    if (cid !== null && cid !== undefined) {
      const idStr = String(cid);
      if (map[idStr]) {
        console.log(`[resolveCourseName] Found in map: ${map[idStr]}`);
        return map[idStr];
      }

      // Secondary check: look through the actual courses array
      const found = coursesList.find(c => {
        if (!c) return false;
        return String(c.courseId) === idStr;
      });
      if (found) {
        console.log(`[resolveCourseName] Found in list: ${found.name}`);
        return found.name;
      }

      console.log(`[resolveCourseName] NO MATCH for id: ${idStr}`);
      return idStr;
    }

    return "N/A";
  };

  const extractList = (data: any): any[] => {
    console.log("extractList input:", data);
    if (Array.isArray(data)) return data;
    if (!data) return [];

    const tryParseObject = (obj: any): any[] | null => {
      if (typeof obj === 'object' && obj !== null && !Array.isArray(obj)) {
        const keys = Object.keys(obj);
        const allNumericKeys = keys.length > 0 && keys.every(k => !isNaN(Number(k)) || /^\d+$/.test(k));
        if (allNumericKeys) {
          return keys.map(k => {
            const val = obj[k];
            if (typeof val === 'string') return { id: k, name: val };
            if (typeof val === 'object' && val !== null) return { id: k, ...val };
            return { id: k };
          });
        }
      }
      return null;
    };

    const parsed = tryParseObject(data);
    if (parsed) return parsed;

    // Look for any property that is an array
    const values = Object.values(data);
    const arrays = values.filter(v => Array.isArray(v));
    if (arrays.length === 1) return arrays[0];

    // If multiple arrays, try to find one that looks like what we want
    if (arrays.length > 1) {
      const likely = arrays.find(arr => {
        const first = arr[0];
        if (!first) return false;
        const keys = Object.keys(first).map(k => k.toLowerCase());
        return keys.includes('name') || keys.includes('email') || keys.includes('message');
      });
      if (likely) return likely;
    }

    const potential = data.data || data.items || data.results || data.courses || data.waitingList || data.feedback || data.Courses || data.WaitingList || (data as any).data?.data;
    if (potential) {
      if (Array.isArray(potential)) return potential;
      const nestedParsed = tryParseObject(potential);
      if (nestedParsed) return nestedParsed;
      if (typeof potential === 'object') {
        const nested = potential.data || potential.items || potential.results || potential.courses || (potential as any).Courses;
        if (Array.isArray(nested)) return nested;
        const twiceNestedParsed = tryParseObject(nested);
        if (twiceNestedParsed) return twiceNestedParsed;
      }
    }
    return Array.isArray(data) ? data : [];
  };

  const fetchCourses = async () => {
    try {
      const storedToken = localStorage.getItem('auth_token');
      if (!storedToken) {
        console.warn("No auth_token found in localStorage before fetching courses.");
      }

      const coursesRes = await apiFetch("api/courses/get-courses", {
        headers: { "Accept": "*/*" }
      });
      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        console.log("Courses API Response:", coursesData);
        const currentCourses = extractList(coursesData);
        setCourses(currentCourses);

        const courseMap: Record<string, string> = {};
        currentCourses.forEach(c => {
          if (!c) return;
          // Strictly use courseId as per user's requirement
          const id = c.courseId;
          const name = c.name;
          if (id !== undefined && id !== null && name) {
            courseMap[String(id)] = name;
          }
        });
        console.log("Generated Course Map:", courseMap);
        setWaitingListCourseMap(courseMap);
        return { currentCourses, courseMap };
      }
    } catch (error) {
      console.error("Failed to fetch courses:", error);
    }
    return { currentCourses: [], courseMap: {} };
  };

  const fetchRecruiterEyes = async () => {
    try {
      const storedToken = localStorage.getItem('auth_token');
      if (!storedToken) {
        console.warn("No auth_token found in localStorage before fetching recruiter eyes.");
      }

      const recruiterEyesRes = await apiFetch(`api/recruiter-eye?pageNumber=1&pageSize=100`, {
        headers: { "Accept": "*/*" }
      });
      if (recruiterEyesRes.ok) {
        const recruiterEyesData = await recruiterEyesRes.json();
        console.log("Recruiter Eyes API Response:", recruiterEyesData);
        const currentRecruiterEyes = extractList(recruiterEyesData);
        console.log("Extracted Recruiter Eyes:", currentRecruiterEyes);
        if (currentRecruiterEyes.length > 0) {
          console.log("First item keys:", Object.keys(currentRecruiterEyes[0]));
          console.log("First item:", currentRecruiterEyes[0]);
        }
        // Ensure each recruiter eye has an 'id' field for table operations
        const normalizedEyes = currentRecruiterEyes.map((eye: any) => {
          // Use recruiterEyeId from the API response and map to id for consistency
          const idValue = eye.recruiterEyeId || eye.id;
          console.log("Processing recruiter eye:", eye, "recruiterEyeId:", idValue);
          return {
            ...eye,
            id: idValue, // Map recruiterEyeId to id for compatibility with UI
            recruiterEyeId: idValue, // Keep the original field as well
          };
        });
        console.log("Normalized Recruiter Eyes:", normalizedEyes);
        setRecruiterEyes(normalizedEyes);
        return normalizedEyes;
      }
    } catch (error) {
      console.error("Failed to fetch recruiter eyes:", error);
    }
    return [];
  };

  const fetchFeedback = async (isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);
    try {
      const feedbackRes = await apiFetch(`api/feedback?pageNumber=${feedbackPage}&pageSize=${ITEMS_PER_PAGE}`);
      if (feedbackRes.ok) {
        const feedbackData = await feedbackRes.json();
        const list = extractList(feedbackData);
        setFeedback(list);
        setHasMoreFeedback(list.length === ITEMS_PER_PAGE);
      }
    } catch (error) {
      console.error("Failed to fetch feedback:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchWaitingList = async (isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);
    try {
      const storedToken = localStorage.getItem('auth_token');
      if (!storedToken) {
        console.warn("No auth_token found in localStorage before fetching waiting list.");
      }

      // Ensure courses are available for mapping
      let currentCourses = courses;
      let courseMap = waitingListCourseMap;

      // Force refresh of courses if map is empty to ensure we have mapping data
      if (currentCourses.length === 0 || Object.keys(courseMap).length === 0) {
        console.log("Course map empty, fetching courses first...");
        const result = await fetchCourses();
        currentCourses = result.currentCourses;
        courseMap = result.courseMap;
      }

      const waitingRes = await apiFetch(`api/waiting-list?pageNumber=${waitingListPage}&pageSize=${ITEMS_PER_PAGE}`);
      if (waitingRes.ok) {
        const waitingData = await waitingRes.json();
        console.log("Waiting List API Response:", waitingData);
        const rawWaitingList = extractList(waitingData);
        const validList = rawWaitingList.filter(u => u && u.email && u.email.includes('@'));

        const enriched = validList.map((user: any) => {
          console.log("Processing user entry for mapping:", user);
          return {
            ...user,
            courseName: resolveCourseName(user, currentCourses, courseMap)
          };
        });
        console.log("Enriched Waiting List:", enriched);
        setWaitingList(enriched);
        setHasMoreWaitingList(rawWaitingList.length === ITEMS_PER_PAGE);
      } else {
        console.error("Waiting list response not OK:", waitingRes.status, waitingRes.statusText);
      }
    } catch (error) {
      console.error("Failed to fetch waiting list:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWaitingList();
  }, [waitingListPage]);

  useEffect(() => {
    fetchFeedback();
  }, [feedbackPage]);

  useEffect(() => {
    fetchCourses();
    fetchRecruiterEyes();
  }, []);

  const handleCreateCourse = async () => {
    try {
      const res = await apiFetch("api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCourse),
      });
      if (res.ok) {
        toast.success("Course created successfully");
        setNewCourse({ name: "" });
        setIsDialogOpen(false);
        fetchCourses();
      } else {
        toast.error("Failed to create course");
      }
    } catch (error) {
      toast.error("Network error creating course");
    }
  };

  const handleUpdateCourse = async () => {
    if (!editingCourse) return;
    try {
      const courseId = editingCourse.courseId;
      const res = await apiFetch(`api/courses/${courseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCourse),
      });
      if (res.ok) {
        toast.success("Course updated successfully");
        setEditingCourse(null);
        fetchCourses();
      } else {
        toast.error("Failed to update course");
      }
    } catch (error) {
      toast.error("Network error updating course");
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm("Are you sure you want to delete this course?")) return;
    try {
      const res = await apiFetch(`api/courses/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Course deleted successfully");
        fetchCourses();
      } else {
        toast.error("Failed to delete course");
      }
    } catch (error) {
      toast.error("Network error deleting course");
    }
  };

  const handleCreateRecruiterEye = async () => {
    try {
      const res = await apiFetch("api/recruiter-eye", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRecruiterEye),
      });
      if (res.ok) {
        const createdData = await res.json();
        console.log("Created Recruiter Eye response:", createdData);
        console.log("Response keys:", createdData ? Object.keys(createdData) : 'null/undefined');
        toast.success("Recruiter Eye created successfully");
        setNewRecruiterEye({ name: "", overview: "" });
        setIsRecruiterEyeDialogOpen(false);
        fetchRecruiterEyes();
      } else {
        toast.error("Failed to create Recruiter Eye");
      }
    } catch (error) {
      toast.error("Network error creating Recruiter Eye");
    }
  };

  const handleUpdateRecruiterEye = async () => {
    if (!editingRecruiterEye) return;
    try {
      const recruiterEyeId = editingRecruiterEye.recruiterEyeId || editingRecruiterEye.id;
      console.log("Updating recruiter eye with ID:", recruiterEyeId);
      const res = await apiFetch(`api/recruiter-eye/${recruiterEyeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingRecruiterEye),
      });
      if (res.ok) {
        toast.success("Recruiter Eye updated successfully");
        setEditingRecruiterEye(null);
        fetchRecruiterEyes();
      } else {
        toast.error("Failed to update Recruiter Eye");
      }
    } catch (error) {
      toast.error("Network error updating Recruiter Eye");
    }
  };

  const handleDeleteRecruiterEye = async (recruiterEye: RecruiterEye) => {
    if (!confirm("Are you sure you want to delete this Recruiter Eye?")) return;
    try {
      const deleteId = recruiterEye.recruiterEyeId || recruiterEye.id;
      console.log("Deleting recruiter eye with ID:", deleteId, "Full object:", recruiterEye);
      const res = await apiFetch(`api/recruiter-eye/${deleteId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Recruiter Eye deleted successfully");
        fetchRecruiterEyes();
      } else {
        toast.error("Failed to delete Recruiter Eye");
      }
    } catch (error) {
      toast.error("Network error deleting Recruiter Eye");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/signin");
    toast.success("Logged out successfully");
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-logo-blue" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8 font-poppins">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-logo-blue font-poppins flex items-center gap-2">
            Admin <span className="bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent">Dashboard</span>
          </h1>
          {refreshing && <Loader2 className="h-5 w-5 animate-spin text-logo-gold" />}
        </div>
        <div className="flex gap-4 items-center">
          <Button onClick={handleLogout} variant="outline" size="sm" className="border-red-200 text-red-600 hover:text-red-700 hover:bg-red-50 font-bold rounded-xl transition-all duration-300">
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-1 sm:grid-cols-4 mb-10 bg-slate-100/50 p-1.5 rounded-2xl h-auto gap-2 border border-slate-200/60 shadow-sm font-poppins">
          <TabsTrigger
            value="waiting-list"
            className="flex items-center gap-2 py-3 px-6 font-semibold rounded-xl transition-all data-[state=active]:bg-white data-[state=active]:text-logo-blue data-[state=active]:shadow-sm border border-transparent data-[state=active]:border-logo-blue/20 font-poppins text-xs sm:text-sm"
          >
            <Users className="h-4 w-4" />
            Waiting List ({waitingList.length})
          </TabsTrigger>
          <TabsTrigger
            value="feedback"
            className="flex items-center gap-2 py-3 px-6 font-semibold rounded-xl transition-all data-[state=active]:bg-white data-[state=active]:text-logo-gold data-[state=active]:shadow-sm border border-transparent data-[state=active]:border-slate-200 font-poppins text-xs sm:text-sm"
          >
            <MessageSquare className="h-4 w-4" />
            Feedback ({feedback.length})
          </TabsTrigger>
          <TabsTrigger
            value="courses"
            className="flex items-center gap-2 py-3 px-6 font-semibold rounded-xl transition-all data-[state=active]:bg-white data-[state=active]:text-logo-blue data-[state=active]:shadow-sm border border-transparent data-[state=active]:border-logo-blue/20 font-poppins text-xs sm:text-sm"
          >
            <BookOpen className="h-4 w-4" />
            Courses ({courses.length})
          </TabsTrigger>
          <TabsTrigger
            value="recruiter-eye"
            className="flex items-center gap-2 py-3 px-6 font-semibold rounded-xl transition-all data-[state=active]:bg-white data-[state=active]:text-logo-blue data-[state=active]:shadow-sm border border-transparent data-[state=active]:border-logo-blue/20 font-poppins text-xs sm:text-sm"
          >
            <Users className="h-4 w-4" />
            Recruiter Eye ({recruiterEyes.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="waiting-list" className="animate-in fade-in slide-in-from-left-4 duration-500">
          <Card className="border border-slate-200 shadow-sm rounded-3xl overflow-hidden bg-white border-t-4 border-t-logo-blue">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50 pb-6 border-b border-slate-100">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 font-poppins flex items-center gap-3">
                  <Users className="h-5 w-5 text-logo-gold" />
                </CardTitle>
              </div>
              <div className="flex items-center gap-2 min-w-[200px]">
                <BookOpen className="h-4 w-4 text-logo-gold" />
                <Select value={selectedCourse} onValueChange={(val) => {
                  setSelectedCourse(val);
                  setWaitingListPage(1);
                }}>
                  <SelectTrigger className="w-full bg-white border-slate-200 rounded-xl font-semibold text-slate-700 shadow-sm focus:ring-logo-blue/20 transition-all duration-300 font-poppins">
                    <SelectValue placeholder="Filter by course" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200 shadow-lg font-poppins">
                    <SelectItem value="all" className="font-semibold font-poppins">All Courses</SelectItem>
                    {courses.filter(course => {
                      if (!course) return false;
                      const cid = course.courseId;
                      return cid !== undefined && cid !== null;
                    }).map((course, index) => {
                      const cid = course.courseId ?? index;
                      return (
                        <SelectItem key={String(cid)} value={String(cid)} className="font-medium font-poppins">
                          {course.name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto w-full">
                <Table className="border-collapse font-poppins w-full">
                  <TableHeader>
                    <TableRow className="border-b border-slate-100 bg-slate-50/30 hover:bg-slate-50/30">
                      <TableHead className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-500 font-poppins">Email</TableHead>
                      <TableHead className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-500 font-poppins">Phone Number</TableHead>
                      <TableHead className="py-4 px-6 text-[11px] font-bold uppercase tracking-wider text-slate-500 font-poppins">Course Name</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(() => {
                      const filtered = waitingList.filter(user => {
                        if (!user) return false;
                        const cid = user.courseId;
                        return selectedCourse === "all" || (cid !== undefined && cid !== null && String(cid) === selectedCourse);
                      });

                      return (
                        <>
                          {filtered.map((user, index) => {
                            const courseName = user.courseName || "N/A";
                            return (
                              <TableRow key={user.waitingListId || `user-${index}`} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-100/60">
                                <TableCell className="py-4 px-6 font-semibold text-slate-900 font-poppins text-sm">{user.email}</TableCell>
                                <TableCell className="py-4 px-6 font-medium text-slate-600 font-poppins text-sm">{user.phoneNumber}</TableCell>
                                <TableCell className="py-4 px-6">
                                  <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600 font-bold px-3 py-1 rounded-lg text-[10px] uppercase tracking-wider font-poppins">
                                    {courseName}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                          <TableRow>
                            <TableCell colSpan={3} className="py-4 px-6">
                              <div className="flex items-center justify-between">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setWaitingListPage(p => Math.max(1, p - 1))}
                                  disabled={waitingListPage === 1}
                                  className="rounded-lg h-8 px-4 font-bold text-xs shadow-sm border-logo-blue/20 hover:bg-logo-blue hover:text-white text-logo-blue transition-all duration-300"
                                >
                                  Previous
                                </Button>
                                <span className="text-xs font-bold text-slate-500">Page {waitingListPage}</span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setWaitingListPage(p => p + 1)}
                                  disabled={!hasMoreWaitingList}
                                  className="rounded-lg h-8 px-4 font-bold text-xs shadow-sm border-logo-gold/20 hover:bg-logo-gold hover:text-white text-logo-gold transition-all duration-300"
                                >
                                  Next
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        </>
                      );
                    })()}
                    {waitingList.length === 0 && (
                      <TableRow key="no-waiting-list">
                        <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">No users in the waiting list.</TableCell>
                      </TableRow>
                    )}
                    {waitingList.length > 0 && waitingList.filter(user => user && (selectedCourse === "all" || String(user.courseId) === selectedCourse)).length === 0 && (
                      <TableRow key="no-filtered-results">
                        <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">No matches for the selected course.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="feedback" className="animate-in fade-in slide-in-from-right-4 duration-500">
          <Card className="border border-slate-200 shadow-sm rounded-3xl overflow-hidden bg-white border-t-4 border-t-logo-gold">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50 pb-6 border-b border-slate-100 px-6 sm:px-8">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 font-poppins flex items-center gap-3">
                  <MessageSquare className="h-5 w-5 text-logo-gold" />
                </CardTitle>
              </div>
              <div className="flex items-center gap-2 min-w-[200px]">
                <Globe className="h-4 w-4 text-logo-gold" />
                <Select value={selectedCountry} onValueChange={(val) => {
                  setSelectedCountry(val);
                  setFeedbackPage(1);
                }}>
                  <SelectTrigger className="w-full bg-white border-slate-200 rounded-xl font-semibold text-slate-700 shadow-sm focus:ring-logo-gold/20 transition-all duration-300 font-poppins">
                    <SelectValue placeholder="Filter by country" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200 shadow-lg font-poppins">
                  <SelectItem value="all" className="font-semibold font-poppins">All Countries</SelectItem>
                  {Array.from(new Set(feedback.filter(f => f && f.country).map(f => String(f.country))))
                    .map(countryId => {
                      const country = ALL_COUNTRIES.find(c => c.id === countryId);
                      return country ? (
                        <SelectItem key={country.id} value={country.id} className="font-medium font-poppins">
                          {country.name}
                        </SelectItem>
                      ) : null;
                    })
                    .filter(Boolean)}
                </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="px-6 sm:px-8 pb-8">
              <div className="grid gap-6">
                {(() => {
                  const filtered = feedback.filter(fb => fb && (selectedCountry === "all" || String(fb.country) === selectedCountry));

                  if (filtered.length > 0) {
                    return (
                      <>
                        {filtered.map((fb, index) => {
                          const countryName = ALL_COUNTRIES.find(c => c.id === String(fb.country))?.name || `Country ID: ${fb.country}`;
                          return (
                            <Card key={fb.id || `fb-${index}`} className="border border-slate-100 hover:border-slate-200 transition-all duration-300 shadow-sm bg-white rounded-2xl group">
                              <CardContent className="p-6">
                                <div className="flex items-start gap-6">
                                  <Avatar className="h-12 w-12 border border-slate-100 shadow-sm shrink-0 bg-slate-50">
                                    <AvatarFallback className="bg-slate-100 text-slate-400">
                                      <Users className="h-6 w-6" />
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 min-w-0 space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-3">
                                        <span className="font-bold text-sm text-slate-900 font-poppins tracking-tight">Anonymous User</span>
                                        <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-200 border-none font-bold text-[10px] px-3 py-1 rounded-full uppercase tracking-wider font-poppins">
                                          <Globe className="h-3 w-3 mr-1.5 inline" />
                                          {countryName}
                                        </Badge>
                                      </div>
                                    </div>
                                    <div className="relative">
                                      <Quote className="absolute -left-2 -top-2 h-4 w-4 text-slate-100 rotate-180" />
                                      <p className="text-sm text-slate-600 leading-relaxed pl-4 font-poppins font-medium">
                                        "{fb.message}"
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                        <div className="flex items-center justify-between mt-6">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setFeedbackPage(p => Math.max(1, p - 1))}
                            disabled={feedbackPage === 1}
                            className="rounded-xl h-9 px-6 font-bold text-xs shadow-sm border-logo-blue/20 hover:bg-logo-blue hover:text-white text-logo-blue transition-all duration-300"
                          >
                            Previous
                          </Button>
                          <span className="text-xs font-bold text-slate-500">Page {feedbackPage}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setFeedbackPage(p => p + 1)}
                            disabled={!hasMoreFeedback}
                            className="rounded-xl h-9 px-6 font-bold text-xs shadow-sm border-logo-gold/20 hover:bg-logo-gold hover:text-white text-logo-gold transition-all duration-300"
                          >
                            Next
                          </Button>
                        </div>
                      </>
                    );
                  }

                  return (
                    <Card className="border-dashed border-2 bg-muted/10">
                      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                          <MessageSquare className="h-6 w-6 text-muted-foreground/40" />
                        </div>
                        <p className="text-muted-foreground font-medium">No feedback entries yet.</p>
                        <p className="text-xs text-muted-foreground/60 max-w-[200px] mt-1">Submitted user feedback will be displayed here.</p>
                      </CardContent>
                    </Card>
                  );
                })()}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="courses" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className="border border-slate-200 shadow-sm rounded-3xl overflow-hidden bg-white border-t-4 border-t-logo-blue">
            <CardHeader className="flex flex-row items-center justify-between bg-slate-50/50 pb-6 border-b border-slate-100 px-6 sm:px-8">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 font-poppins flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-logo-blue" />
                </CardTitle>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-bold rounded-2xl shadow-sm transition-all h-auto py-3 px-8 uppercase tracking-widest text-[11px] font-poppins">
                    <Plus className="h-4 w-4 mr-2" />
                    New Course
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl border-slate-200 font-poppins">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-slate-900 font-poppins">Add New Course</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4 font-poppins">
                    <div className="grid gap-2 font-poppins">
                      <Label htmlFor="name" className="text-logo-blue font-semibold font-poppins">Course Name</Label>
                      <Input
                        id="name"
                        value={newCourse.name}
                        onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
                        className="border-slate-200 focus:border-logo-blue focus:ring-logo-blue/20 rounded-xl font-poppins"
                        placeholder="e.g. Fullstack Web Development"
                      />
                    </div>
                  </div>
                  <DialogFooter className="font-poppins">
                    <Button onClick={handleCreateCourse} className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-poppins">Create Course</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto w-full">
                <Table className="border-collapse font-poppins w-full">
                  <TableHeader>
                    <TableRow className="border-b border-slate-100 bg-slate-50/50 hover:bg-slate-50/50">
                      <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500 font-poppins">Name</TableHead>
                      <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500 text-right font-poppins">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(() => {
                      const filtered = courses.filter(Boolean);
                      const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
                      const paginated = filtered.slice((coursesPage - 1) * ITEMS_PER_PAGE, coursesPage * ITEMS_PER_PAGE);

                      return (
                        <>
                          {paginated.map((course, index) => {
                            const id = course.courseId;
                            const isEditing = editingCourse && (
                              (id !== undefined && (editingCourse.courseId === id))
                            );
                            return (
                              <TableRow key={id || `course-${index}`} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-100/60">
                                <TableCell className="py-4 px-6">
                                  {isEditing ? (
                                    <Input
                                      className="rounded-lg border-slate-200 font-semibold text-sm"
                                      value={editingCourse.name}
                                      onChange={(e) => setEditingCourse({ ...editingCourse, name: e.target.value })}
                                    />
                                  ) : (
                                    <span className="font-bold text-slate-900 font-poppins text-sm">{course.name}</span>
                                  )}
                                </TableCell>
                                <TableCell className="py-4 px-6 text-right space-x-1">
                                  {isEditing ? (
                                    <>
                                      <Button size="icon" variant="ghost" onClick={handleUpdateCourse} className="hover:bg-green-50 rounded-full h-9 w-9">
                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                      </Button>
                                      <Button size="icon" variant="ghost" onClick={() => setEditingCourse(null)} className="hover:bg-red-50 rounded-full h-9 w-9">
                                        <X className="h-4 w-4 text-red-600" />
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button size="icon" variant="ghost" onClick={() => setEditingCourse(course)} className="hover:bg-logo-blue/10 rounded-full h-9 w-9 group-hover:bg-logo-blue/10">
                                        <Pencil className="h-4 w-4 text-logo-blue" />
                                      </Button>
                                      <Button size="icon" variant="ghost" onClick={() => handleDeleteCourse(String(course.courseId))} className="hover:bg-red-50 rounded-full h-9 w-9 group-hover:bg-red-50">
                                        <Trash2 className="h-4 w-4 text-red-600" />
                                      </Button>
                                    </>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                          {filtered.length > 0 && (
                            <TableRow>
                              <TableCell colSpan={2} className="py-4 px-6">
                                <div className="flex items-center justify-between">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCoursesPage(p => Math.max(1, p - 1))}
                                    disabled={coursesPage === 1}
                                    className="rounded-lg h-8 px-4 font-bold text-xs shadow-sm border-logo-blue/20 hover:bg-logo-blue hover:text-white text-logo-blue transition-all duration-300"
                                  >
                                    Previous
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCoursesPage(p => Math.min(totalPages, p + 1))}
                                    disabled={coursesPage === totalPages}
                                    className="rounded-lg h-8 px-4 font-bold text-xs shadow-sm border-logo-gold/20 hover:bg-logo-gold hover:text-white text-logo-gold transition-all duration-300"
                                  >
                                    Next
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      );
                    })()}
                    {courses.length === 0 && (
                      <TableRow key="no-courses">
                        <TableCell colSpan={2} className="text-center py-4 text-muted-foreground">No courses found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recruiter-eye" className="animate-in fade-in slide-in-from-right-4 duration-500">
          <Card className="border border-slate-200 shadow-sm rounded-3xl overflow-hidden bg-white border-t-4 border-t-logo-blue">
            <CardHeader className="flex flex-row items-center justify-between bg-slate-50/50 pb-6 border-b border-slate-100 px-6 sm:px-8">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 font-poppins flex items-center gap-3">
                  <Users className="h-5 w-5 text-logo-blue" />
                </CardTitle>
              </div>
              <Dialog open={isRecruiterEyeDialogOpen} onOpenChange={setIsRecruiterEyeDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-bold rounded-2xl shadow-sm transition-all h-auto py-3 px-8 uppercase tracking-widest text-[11px] font-poppins">
                    <Plus className="h-4 w-4 mr-2" />
                    New Recruiter Eye
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl border-slate-200 font-poppins">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-slate-900 font-poppins">Add New Recruiter Eye</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4 font-poppins">
                    <div className="grid gap-2 font-poppins">
                      <Label htmlFor="re-name" className="text-logo-blue font-semibold font-poppins">Name</Label>
                      <Input
                        id="re-name"
                        value={newRecruiterEye.name}
                        onChange={(e) => setNewRecruiterEye({ ...newRecruiterEye, name: e.target.value })}
                        className="border-slate-200 focus:border-logo-blue focus:ring-logo-blue/20 rounded-xl font-poppins"
                        placeholder="e.g. Technical Skills Assessment"
                      />
                    </div>
                    <div className="grid gap-2 font-poppins">
                      <Label htmlFor="re-overview" className="text-logo-blue font-semibold font-poppins">Overview</Label>
                      <Input
                        id="re-overview"
                        value={newRecruiterEye.overview}
                        onChange={(e) => setNewRecruiterEye({ ...newRecruiterEye, overview: e.target.value })}
                        className="border-slate-200 focus:border-logo-blue focus:ring-logo-blue/20 rounded-xl font-poppins"
                        placeholder="e.g. Assessment tool for evaluating technical skills"
                      />
                    </div>
                  </div>
                  <DialogFooter className="font-poppins">
                    <Button onClick={handleCreateRecruiterEye} className="bg-gradient-to-r from-logo-blue to-logo-gold hover:from-logo-blue/90 hover:to-logo-gold/90 text-white font-poppins">Create Recruiter Eye</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto w-full">
                <Table className="border-collapse font-poppins w-full">
                  <TableHeader>
                    <TableRow className="border-b border-slate-100 bg-slate-50/50 hover:bg-slate-50/50">
                      <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500 font-poppins">Name</TableHead>
                      <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500 font-poppins">Overview</TableHead>
                      <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500 text-right font-poppins">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(() => {
                      const filtered = recruiterEyes.filter(Boolean);
                      const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
                      const paginated = filtered.slice((recruiterEyesPage - 1) * ITEMS_PER_PAGE, recruiterEyesPage * ITEMS_PER_PAGE);

                      return (
                        <>
                          {paginated.map((recruiterEye, index) => {
                            const id = recruiterEye.recruiterEyeId || recruiterEye.id;
                            const isEditing = editingRecruiterEye && (
                              (id !== undefined && ((editingRecruiterEye.recruiterEyeId || editingRecruiterEye.id) === id))
                            );
                            return (
                              <TableRow key={id || `re-${index}`} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-100/60">
                                <TableCell className="py-4 px-6">
                                  {isEditing ? (
                                    <Input
                                      className="rounded-lg border-slate-200 font-semibold text-sm"
                                      value={editingRecruiterEye.name}
                                      onChange={(e) => setEditingRecruiterEye({ ...editingRecruiterEye, name: e.target.value })}
                                    />
                                  ) : (
                                    <span className="font-bold text-slate-900 font-poppins text-sm">{recruiterEye.name}</span>
                                  )}
                                </TableCell>
                                <TableCell className="py-4 px-6">
                                  {isEditing ? (
                                    <Input
                                      className="rounded-lg border-slate-200 font-semibold text-sm"
                                      value={editingRecruiterEye.overview}
                                      onChange={(e) => setEditingRecruiterEye({ ...editingRecruiterEye, overview: e.target.value })}
                                    />
                                  ) : (
                                    <span className="text-slate-600 font-poppins text-sm">{recruiterEye.overview}</span>
                                  )}
                                </TableCell>
                                <TableCell className="py-4 px-6 text-right space-x-1">
                                  {isEditing ? (
                                    <>
                                      <Button size="icon" variant="ghost" onClick={handleUpdateRecruiterEye} className="hover:bg-green-50 rounded-full h-9 w-9">
                                        <CheckCircle className="h-4 w-4 text-green-600" />
                                      </Button>
                                      <Button size="icon" variant="ghost" onClick={() => setEditingRecruiterEye(null)} className="hover:bg-red-50 rounded-full h-9 w-9">
                                        <X className="h-4 w-4 text-red-600" />
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button size="icon" variant="ghost" onClick={() => setEditingRecruiterEye(recruiterEye)} className="hover:bg-logo-blue/10 rounded-full h-9 w-9 group-hover:bg-logo-blue/10">
                                        <Pencil className="h-4 w-4 text-logo-blue" />
                                      </Button>
                                      <Button size="icon" variant="ghost" onClick={() => handleDeleteRecruiterEye(recruiterEye)} className="hover:bg-red-50 rounded-full h-9 w-9 group-hover:bg-red-50">
                                        <Trash2 className="h-4 w-4 text-red-600" />
                                      </Button>
                                    </>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                          {filtered.length > 0 && (
                            <TableRow>
                              <TableCell colSpan={3} className="py-4 px-6">
                                <div className="flex items-center justify-between">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setRecruiterEyesPage(p => Math.max(1, p - 1))}
                                    disabled={recruiterEyesPage === 1}
                                    className="rounded-lg h-8 px-4 font-bold text-xs shadow-sm border-logo-blue/20 hover:bg-logo-blue hover:text-white text-logo-blue transition-all duration-300"
                                  >
                                    Previous
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setRecruiterEyesPage(p => Math.min(totalPages, p + 1))}
                                    disabled={recruiterEyesPage === totalPages}
                                    className="rounded-lg h-8 px-4 font-bold text-xs shadow-sm border-logo-gold/20 hover:bg-logo-gold hover:text-white text-logo-gold transition-all duration-300"
                                  >
                                    Next
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      );
                    })()}
                    {recruiterEyes.length === 0 && (
                      <TableRow key="no-recruiter-eyes">
                        <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">No Recruiter Eyes found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Helper components for the edit mode
const CheckCircle = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const X = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export default AdminDashboard;
