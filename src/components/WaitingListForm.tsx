import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Check } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface WaitingListFormProps {
  onSuccess?: () => void;
  initialCourseId?: number;
  title?: string;
  description?: string;
}

interface Course {
  id?: number;
  courseId?: number;
  name: string;
}

export function WaitingListForm({
  onSuccess,
  initialCourseId = 0,
  title,
  description
}: WaitingListFormProps) {
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId > 0 ? initialCourseId.toString() : "");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await apiFetch("/api/courses/get-courses");
        if (response.ok) {
          const data = await response.json();
          const coursesList = Array.isArray(data) ? data : (data.data || data.courses || data.items || data.results || []);
          setCourses(coursesList);
        }
      } catch (error) {
        console.error("Error fetching courses:", error);
      }
    };
    fetchCourses();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !phoneNumber || !selectedCourseId) {
      toast({
        title: "Required Fields",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiFetch("api/waiting-list", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          phoneNumber,
          courseId: parseInt(selectedCourseId, 10),
        }),
      });

      if (response.ok) {
        setIsSuccess(true);
        toast({
          title: "Success!",
          description: "You've been added to the waiting list.",
        });

        // Wait 2 seconds before calling onSuccess to let the user see the success message
        if (onSuccess) {
          setTimeout(() => {
            onSuccess();
          }, 2000);
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to join waiting list");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="py-8 text-center space-y-4 animate-in fade-in zoom-in duration-300">
        <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
          <Check className="h-6 w-6 text-green-600" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-slate-900">Successfully Added!</h3>
          <p className="text-slate-600">
            Thank you for joining our waiting list. You'll be notified as soon as access is available.
          </p>
        </div>
        {onSuccess && (
          <p className="text-sm bg-gradient-to-r from-logo-blue to-logo-gold bg-clip-text text-transparent font-medium animate-pulse">
            Redirecting to dashboard...
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!isSuccess && (title || description) && (
        <DialogHeader className="text-center sm:text-center pb-2">
          {title && (
            <DialogTitle className="text-2xl font-bold bg-gradient-to-br from-logo-blue to-logo-gold bg-clip-text text-transparent">
              {title}
            </DialogTitle>
          )}
          {description && (
            <DialogDescription className="text-center">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>
      )}
      <form onSubmit={handleSubmit} className="space-y-6 py-4">
      <div className="space-y-2">
        <Label htmlFor="waiting-list-email" className="text-sm font-semibold">Email Address</Label>
        <Input
          id="waiting-list-email"
          type="email"
          placeholder="user@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="waiting-list-phone" className="text-sm font-semibold">Phone Number</Label>
        <Input
          id="waiting-list-phone"
          type="tel"
          placeholder="Enter phone number"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="waiting-list-course" className="text-sm font-semibold">Course of Interest</Label>
        <Select
          value={selectedCourseId}
          onValueChange={setSelectedCourseId}
          disabled={isLoading}
        >
          <SelectTrigger id="waiting-list-course">
            <SelectValue placeholder="Select a course" />
          </SelectTrigger>
          <SelectContent>
            {courses.length > 0 ? (
              courses
                .filter((course) => course && (course.id !== undefined || course.courseId !== undefined))
                .map((course) => {
                  const id = course.id || course.courseId;
                  return (
                    <SelectItem key={id} value={String(id)}>
                      {course.name || "Unnamed Course"}
                    </SelectItem>
                  );
                })
            ) : (
              <SelectItem value="0" disabled>No courses available</SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>
      <Button
        type="submit"
        disabled={isLoading}
        className="w-full bg-gradient-to-r from-logo-gold to-logo-blue hover:from-logo-gold/90 hover:to-logo-blue/90 text-white font-bold py-6 shadow-lg transition-all duration-200"
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Joining...
          </>
        ) : (
          "Join Waiting List"
        )}
      </Button>
    </form>
    </div>
  );
}
