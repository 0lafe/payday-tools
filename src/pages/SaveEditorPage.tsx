import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SaveContext } from "@/context/SaveContext";
import {
  decodeSave,
  SaveError,
  setValue,
  type Path,
  type SaveFile,
  type SaveValue,
} from "@/lib/save";
import { cn } from "cn";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileUp } from "lucide-react";
import Content from "@/components/saves/Content";
import SideNav from "@/components/saves/SideNav";

export default function SaveEditorPage() {
  const [saveFile, setSaveFile] = useState<{
    name: string;
    save: SaveFile;
  } | null>(null);
  const [section, setSection] = useState("progression");
  const [errors, setErrors] = useState<string[]>([]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDropAccepted: ([file]) => {
      handleFile(file);
    },
    onDropRejected: ([rejection]) => {
      setErrors(
        rejection.errors.map((error) => {
          return error.message;
        }),
      );
    },
    accept: {
      "application/x-pd2-save": [".sav"],
    },
    multiple: false,
  });

  async function handleFile(file: File) {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setSaveFile({ name: file.name, save: decodeSave(bytes) });
      setErrors([]);
    } catch (error) {
      setErrors([
        error instanceof SaveError
          ? error.message
          : "Could not read this file.",
      ]);
    }
  }

  function updateSave(path: Path, value: SaveValue) {
    setSaveFile((prev) => {
      if (!prev) return null;

      return {
        ...prev,
        save: setValue(prev.save, path, value),
      };
    });
  }

  if (saveFile) {
    return (
      <SaveContext value={{ save: saveFile.save, updateSave }}>
        <div className="flex flex-1 flex-col md:flex-row">
          <SideNav
            fileName={saveFile.name}
            section={section}
            onSectionChange={setSection}
          />
          <Content section={section} />
        </div>
      </SaveContext>
    );
  } else {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <Card
          className={cn(
            "w-full max-w-md cursor-pointer",
            isDragActive && "ring ring-primary bg-primary/10",
          )}
          {...getRootProps()}
        >
          <CardHeader>
            <CardTitle>
              <h1>PAYDAY 2 Save Editor</h1>
            </CardTitle>
            <CardDescription>
              Drop your save file in or click here to upload
              <input {...getInputProps()} />
            </CardDescription>
            <CardContent
              className={cn(
                "flex justify-center py-8",
                isDragActive && "text-primary",
              )}
            >
              <FileUp color="currentColor" size="48" />
            </CardContent>
          </CardHeader>
          {errors.map((error, index) => (
            <CardContent key={`error-${index}`}>
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            </CardContent>
          ))}
        </Card>
      </main>
    );
  }
}
