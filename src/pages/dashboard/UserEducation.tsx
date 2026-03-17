import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { apiFetch, isAuthExpired } from "@/lib/api";
import { Plus, Trash2, Edit2 } from "lucide-react";

interface Education {
  id: string;
  educationId: string;
  educationLevel: string | number;
  startDate: string;
  endDate: string;
  description: string;
}

interface EnumOption {
  id: string;
  name: string;
}

// Map to store education level ID by name for quick lookup
let educationLevelMap: Record<string, string> = {};

const UserEducation = forwardRef((props, ref) => {
  const [educations, setEducations] = useState<Education[]>([]);
  const [educationLevels, setEducationLevels] = useState<EnumOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEducationId, setEditingEducationId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    educationLevel: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  useImperativeHandle(ref, () => ({
    triggerAdd: handleAddClick
  }));

  // Fetch educations and education levels on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Fetch education levels FIRST, then educations
        // This ensures the mapping is ready when educations are displayed
        await fetchEducationLevels();
        await fetchEducations();
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const fetchEducationLevels = async () => {
    try {
      console.log("Starting to fetch education levels from /api/enums/all-enums");
      const response = await apiFetch("/api/enums/all-enums");
      console.log("Response status:", response.status, "OK:", response.ok);

      if (response.ok) {
        const apiResponse = await response.json();
        console.log("Raw API response from /api/enums/all-enums:", apiResponse);

        let items: any[] = [];

        // Handle different response structures
        if (Array.isArray(apiResponse)) {
          // Case 1: API returns array directly
          items = apiResponse;
          console.log("API returned array directly with length:", items.length);
        } else if (apiResponse && typeof apiResponse === "object") {
          console.log("API response keys:", Object.keys(apiResponse));

          // Check for 'data' wrapper
          const data = apiResponse.data || apiResponse;

          // Check for 'EducationLevel' key
          if (Array.isArray(data.EducationLevel)) {
            items = data.EducationLevel;
            console.log("Found EducationLevel array with length:", items.length);
          } else if (Array.isArray(data.educationLevel)) {
            items = data.educationLevel;
          } else if (Array.isArray(data)) {
            items = data;
          }
        }

        // Only update if we got valid items
        if (Array.isArray(items) && items.length > 0) {
          console.log("Education levels successfully fetched:", items);
          // Transform API response to match expected format: map 'key' to 'id' and 'value' to 'name'
          const transformedItems = items.map((item: any) => ({
            id: item.key !== undefined ? String(item.key) : String(item.id || item.keyId || ""),
            name: item.value || item.name || item.educationLevelName || "",
          })).filter(item => item.id && item.name);

          setEducationLevels(transformedItems);
          // Build a map for quick lookup from name to ID
          transformedItems.forEach((item) => {
            educationLevelMap[item.name] = item.id;
          });
          console.log("Education level map built:", educationLevelMap);
          console.log("Transformed education levels array:", transformedItems);
        } else {
          console.warn("No education levels found in API response.");
        }
      } else if (isAuthExpired(response)) {
        console.log("User session expired (401) while fetching education levels");
        toast({
          title: "Session expired",
          description: "Your session has expired. Please log in again to continue.",
          variant: "destructive",
        });
      } else {
        const errorText = await response.text().catch(() => "");
        console.error("Failed to fetch education levels, status:", response.status, "Error:", errorText);
      }
    } catch (error) {
      console.error("Error fetching education levels:", error);
    }
  };

  const fetchEducations = async () => {
    try {
      // First, get the list of education IDs
      const listResponse = await apiFetch("/api/Users/Education/all-education");
      if (listResponse.ok) {
        const data = await listResponse.json();
        const items = Array.isArray(data) ? data : data.data || [];

        console.log("Education IDs fetched:", items);

        // For each education, fetch the full record by ID to get complete data
        const fullEducations = await Promise.all(
          items.map(async (item: any) => {
            const educationId = item.id || item.educationId || item.educationLevelId || item.EducationId;
            try {
              const response = await apiFetch(`/api/Users/Education/${educationId}`);
              if (response.ok) {
                const fullRecord = await response.json();
                console.log(`Full record for educationId ${educationId}:`, fullRecord);

                // Map PascalCase to camelCase for consistent internal usage if needed
                return {
                  ...fullRecord,
                  id: educationId,
                  educationId: educationId,
                  educationLevel: fullRecord.educationLevel ?? fullRecord.EducationLevel,
                  startDate: fullRecord.startDate ?? fullRecord.StartDate,
                  endDate: fullRecord.endDate ?? fullRecord.EndDate,
                  description: fullRecord.description ?? fullRecord.Description,
                };
              } else {
                // Fallback to list data if individual fetch fails
                console.warn(`Failed to fetch full record for educationId ${educationId}`);
                return {
                  ...item,
                  id: educationId,
                  educationId: educationId,
                  educationLevel: item.educationLevel ?? item.EducationLevel,
                  startDate: item.startDate ?? item.StartDate,
                  endDate: item.endDate ?? item.EndDate,
                  description: item.description ?? item.Description,
                };
              }
            } catch (error) {
              console.error(`Error fetching full record for educationId ${educationId}:`, error);
              // Fallback to list data if fetch fails
              return {
                ...item,
                id: educationId,
                educationId: educationId,
              };
            }
          })
        );

        console.log("All full education records fetched:", fullEducations);
        setEducations(fullEducations);
      } else if (isAuthExpired(listResponse)) {
        console.log("User session expired (401) while fetching education list");
        toast({
          title: "Session expired",
          description: "Your session has expired. Please log in again to continue.",
          variant: "destructive",
        });
      } else {
        console.error("Failed to fetch educations, status:", listResponse.status);
        toast({
          title: "Unable to load education",
          description: "We're having trouble loading your education history. Please refresh the page or try again later.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching educations:", error);
      toast({
        title: "Unable to load education",
        description: "We're having trouble loading your education history. Please refresh the page or try again later.",
        variant: "destructive",
      });
    }
  };

  const handleAddClick = async () => {
    setEditingId(null);
    setEditingEducationId(null);
    setFormData({
      educationLevel: "",
      startDate: "",
      endDate: "",
      description: "",
    });
    // Fetch education levels when opening the dialog
    await fetchEducationLevels();
    setShowDialog(true);
  };

  const handleEditClick = (education: Education) => {
    setEditingId(education.id);
    setEditingEducationId(education.educationId);
    // Find the name for this education level ID
    const levelName = educationLevels.find(
      (level) => String(level.id) === String(education.educationLevel)
    )?.name;

    // For records with invalid education level, set form to empty so user can reselect
    const formLevelValue = levelName || "";

    setFormData({
      educationLevel: formLevelValue,
      startDate: education.startDate ? education.startDate.split("T")[0] : "",
      endDate: education.endDate ? education.endDate.split("T")[0] : "",
      description: education.description || "",
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this education?")) return;

    try {
      const response = await apiFetch(
        `/api/Users/Education/${id}`,
        { method: "DELETE" }
      );

      // Check if it's a success status (2xx) or if the API returned an error message
      if (response.ok || response.status === 200 || response.status === 204) {
        setEducations(educations.filter((e) => e.id !== id));
        toast({
          title: "Success",
          description: "Education deleted successfully",
        });
      } else if (isAuthExpired(response)) {
        toast({
          title: "Session expired",
          description: "Your session has expired. Please log in again to continue.",
          variant: "destructive",
        });
      } else {
        let errorMessage = "Failed to delete education";
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (parseError) {
          // Response is not JSON, try to get text
          try {
            const textResponse = await response.text();
            if (textResponse && textResponse !== "xhr error") {
              errorMessage = textResponse;
            }
          } catch (e) {
            // Couldn't parse response
          }
        }
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error deleting education:", error);
      toast({
        title: "Error",
        description: "Failed to delete education",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    if (
      !formData.educationLevel ||
      !formData.startDate ||
      !formData.endDate ||
      !formData.description
    ) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    try {
      // Find education level ID from the state array instead of relying on the map
      const selectedLevel = educationLevels.find(
        (level) => level.name === formData.educationLevel
      );

      console.log("Form education level selected:", formData.educationLevel);
      console.log("Found level object:", selectedLevel);

      if (!selectedLevel) {
        toast({
          title: "Error",
          description: "Please select a valid education level",
          variant: "destructive",
        });
        return;
      }

      const educationLevelId = parseInt(selectedLevel.id, 10);

      // Try both camelCase and PascalCase in payload to be safe
      const payload: any = {
        EducationLevel: educationLevelId,
        EducationLevelId: educationLevelId,
        StartDate: new Date(formData.startDate).toISOString(),
        EndDate: new Date(formData.endDate).toISOString(),
        Description: formData.description,
      };

      if (editingEducationId) {
        payload.EducationId = editingEducationId;
        payload.EducationLevelId = educationLevelId;
      }

      console.log("Payload to send:", payload);

      if (editingId) {
        // Update existing
        const response = await apiFetch(
          `/api/Users/Education/${editingEducationId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        if (response.ok) {
          // Try to parse response, but it may not have a body
          let updated: any = null;
          try {
            updated = await response.json();
          } catch (e) {
            // No JSON response body, use the form data instead
            updated = payload;
          }

          // Update the education with new data, preserving the actual ID
          const itemWithId = {
            ...educations.find((e) => e.id === editingId),
            ...updated,
            id: updated.id || updated.educationId || updated.educationLevelId || updated.EducationId || editingId,
            educationId: updated.educationId || editingEducationId,
            educationLevel: updated.educationLevel ?? updated.EducationLevel ?? educationLevelId,
            startDate: updated.startDate ?? updated.StartDate ?? payload.StartDate,
            endDate: updated.endDate ?? updated.EndDate ?? payload.EndDate,
            description: updated.description ?? updated.Description ?? payload.Description,
          };
          setEducations(
            educations.map((e) => (e.id === editingId ? itemWithId : e))
          );
          toast({
            title: "Success",
            description: "Education updated successfully",
          });
          setShowDialog(false);
        } else if (isAuthExpired(response)) {
          toast({
            title: "Session expired",
            description: "Your session has expired. Please log in again to continue.",
            variant: "destructive",
          });
        } else {
          let errorMessage = "Failed to update education";
          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (e) {
            // Response is not JSON
          }
          toast({
            title: "Error",
            description: errorMessage,
            variant: "destructive",
          });
        }
      } else {
        // Create new
        const response = await apiFetch(
          "/api/Users/Education/add-education",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        if (response.ok) {
          const created = await response.json();
          console.log("Created education response from API:", created);
          // Use the actual ID from API response
          const itemWithId = {
            ...created,
            id: created.id || created.educationId || created.educationLevelId || created.EducationId,
            educationId: created.educationId || created.EducationId,
            educationLevel: created.educationLevel ?? created.EducationLevel ?? educationLevelId,
            startDate: created.startDate ?? created.StartDate ?? payload.StartDate,
            endDate: created.endDate ?? created.EndDate ?? payload.EndDate,
            description: created.description ?? created.Description ?? payload.Description,
          };
          console.log("Item with ID before adding to state:", itemWithId);
          setEducations([...educations, itemWithId]);
          toast({
            title: "Success",
            description: "Education added successfully",
          });
          setShowDialog(false);
        } else if (isAuthExpired(response)) {
          toast({
            title: "Session expired",
            description: "Your session has expired. Please log in again to continue.",
            variant: "destructive",
          });
        } else {
          let errorMessage = "Failed to add education";
          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (e) {
            // Response is not JSON
          }
          toast({
            title: "Error",
            description: errorMessage,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error("Error submitting education:", error);
      toast({
        title: "Error",
        description: "Failed to submit education",
        variant: "destructive",
      });
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-logo-blue border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {educations.length === 0 && !loading && (
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="pt-12 pb-12 text-center">
            <p className="text-muted-foreground mb-4">No education records yet</p>
            <Button
              onClick={handleAddClick}
              variant="outline"
              className="text-logo-blue border-logo-blue hover:bg-logo-blue/10"
            >
              Add Your First Education
            </Button>
          </CardContent>
        </Card>
      )}

      {educations.length > 0 && (
        <div className="flex justify-start">
          <div className="flex flex-col gap-6 w-full md:w-1/2">
            {educations.map((education) => {
              console.log("=== Rendering education ===");
              console.log("Education record:", education);
              console.log("Education level value:", education.educationLevel, "Type:", typeof education.educationLevel);
              console.log("Available educationLevels array:", educationLevels);

              // Check if education level is invalid (0 or missing)
              const isInvalidLevel = education.educationLevel === 0 || !education.educationLevel;

              const levelName = educationLevels.find((level) => {
                const matches = String(level.id) === String(education.educationLevel);
                console.log(`  Comparing: level.id="${level.id}" (${typeof level.id}) === education.educationLevel="${education.educationLevel}" (${typeof education.educationLevel}) = ${matches}`);
                return matches;
              })?.name;

              console.log("Found level name:", levelName);
              const displayName = levelName || (isInvalidLevel
                ? "Education Level Not Set"
                : `Unknown Level (${education.educationLevel})`);

              // Special card for invalid education levels
              if (isInvalidLevel) {
                return (
                  <Card key={education.id} className="border-yellow-500/50 bg-yellow-50 dark:bg-yellow-950/20 relative group">
                    <div className="absolute top-4 right-4 flex gap-1 z-10">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEditClick(education)}
                        className="text-blue-600 border border-blue-200 hover:bg-blue-50 rounded-full h-8 w-8 bg-white shadow-sm"
                        title="Edit and select education level"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(education.id)}
                        className="text-red-600 border border-red-200 hover:bg-red-50 rounded-full h-8 w-8 bg-white shadow-sm"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <CardHeader className="pb-3 pt-6 px-6">
                      <div className="space-y-2">
                        <CardTitle className="text-base font-bold text-yellow-700 dark:text-yellow-300 pr-16">
                          {displayName}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground font-medium">
                          {new Date(education.startDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })} —{" "}
                          {new Date(education.endDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}
                        </p>
                      </div>
                    </CardHeader>
                    <CardContent className="px-6 pb-6">
                      <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-3 font-medium">
                        ⚠️ This education record needs a level assigned. Please click the edit button and select an education level to save it properly.
                      </p>
                      <p className="text-sm text-foreground font-medium leading-relaxed">{education.description}</p>
                    </CardContent>
                  </Card>
                );
              }

              // Normal card for valid education records
              return (
              <Card key={education.id} className="border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col relative group">
              <div className="absolute top-4 right-4 flex gap-1 z-10">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleEditClick(education)}
                  className="text-slate-400 hover:text-logo-blue hover:bg-logo-blue/5 rounded-full h-8 w-8 bg-white shadow-sm border border-slate-100"
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDelete(education.id)}
                  className="text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full h-8 w-8 bg-white shadow-sm border border-slate-100"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
                <CardHeader className="pb-3 pt-6 px-6">
                  <div className="space-y-2">
                    <CardTitle className="text-base font-bold text-slate-900 leading-tight pr-16">
                      {displayName}
                    </CardTitle>
                    <div className="flex items-center text-xs text-slate-500 font-medium">
                      <span>{new Date(education.startDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}</span>
                      <span className="mx-1">—</span>
                      <span>{new Date(education.endDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="px-6 pb-6 flex-1">
                  <p className="text-sm text-slate-600 leading-relaxed font-medium">{education.description}</p>
                </CardContent>
              </Card>
              );
            })}
          </div>
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-h-[95vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Update Education" : "Add Education"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update your education details"
                : "Add a new education entry"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="educationLevel">Education Level</Label>
              <Select value={formData.educationLevel} onValueChange={(value) =>
                setFormData({ ...formData, educationLevel: value })
              }>
                <SelectTrigger id="educationLevel">
                  <SelectValue placeholder="Select education level" />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(educationLevels) && educationLevels.map((level, index) => (
                    <SelectItem key={`${level.id}-${index}`} value={level.name}>
                      {level.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Describe your education"
                rows={4}
                required
              />
            </div>

            <div className="flex gap-3 justify-end pt-6">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => setShowDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="lg"
                className="bg-logo-blue hover:bg-logo-blue/90 text-white font-bold"
              >
                {editingId ? "Update" : "Add"} Education
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
});

export default UserEducation;
