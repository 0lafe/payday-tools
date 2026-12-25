import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { decodeSave, SaveError, type SaveFile } from "@/lib/save";
import { cn } from "cn";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileUp } from "lucide-react";

export default function SaveEditorPage() {
  const [saveFile, setSaveFile] = useState<{
    name: string;
    save: SaveFile;
  } | null>(null);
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
    multiple: false,
    accept: { "application/x-pd2-save": [".sav"] },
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

  if (saveFile) {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <Card className="w-full max-w-md">Save Loaded :)</Card>
      </main>
    );
  } else {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <Card
          className={cn(
            "w-full max-w-md cursor-pointer",
            isDragActive && "ring ring-payday-main bg-primary/10",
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
                isDragActive && "text-payday-main",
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
