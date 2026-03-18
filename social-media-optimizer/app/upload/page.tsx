"use client";
import { FileRejection, useDropzone } from "react-dropzone";
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";

export default function UploadPage() {
	const [files, setFiles] = useState<
		Array<{
			id: string; // unique identifier for the file
			file: File; // the actual file object
			progress: number; // upload progress
			isUploading: boolean; // whether the file is currently being uploaded
			key?: string; // S3 key for the uploaded file, if available
			isDeleting: boolean; // whether the file is currently being deleted
			error: boolean; // whether there was an error during upload or delete
		}>
	>([]);
	const uploadFile = async (file: File) => {
		setFiles((prevFiles) =>
			prevFiles.map((f) =>
				f.file === file ? { ...f, isUploading: true, error: false } : f,
			),
		);
		try {
			const res = await fetch("/api/s3-upload", {
				method: "POST",
				body: JSON.stringify({
					filename: file.name,
					fileType: file.type,
				}),
			});

			const { uploadUrl } = await res.json();
			console.log("Received upload URL:", uploadUrl);
			//Upload to file to S3 using the pre-signed URL
			await fetch(uploadUrl, {
				method: "PUT",
				body: file,
				headers: { "Content-Type": file.type },
			});
			toast.success("File uploaded successfully.");
		} catch (error) {
			setFiles((prevFiles) =>
				prevFiles.map((f) =>
					f.file === file
						? { ...f, isUploading: false, error: true, progress: 0 }
						: f,
				),
			);
		}
	};
	// Called on successful file input
	const onDrop = useCallback((acceptedFiles: File[]) => {
		setFiles((prevFiles) => [
			...prevFiles,
			...acceptedFiles.map((file) => ({
				id: uuidv4(),
				file: file,
				progress: 0,
				isUploading: false,
				isDeleting: false,
				error: false,
			})),
		]);
		acceptedFiles.forEach(uploadFile);
	}, []);

	// Called if invalid file input
	const onDropRejected = useCallback((rejectedFiles: FileRejection[]) => {
		if (rejectedFiles.length > 0) {
			const tooManyFiles = rejectedFiles.find(
				(file) => file.errors[0].code === "too-many-files",
			);
			const fileTooLarge = rejectedFiles.find(
				(file) => file.errors[0].code === "file-too-large",
			);
			if (tooManyFiles) {
				toast.error("You can only upload one file at a time.");
			}
			if (fileTooLarge) {
				toast.error("File size exceeds 5MB limit.");
			}
		}
	}, []);
	// TODO: adjust callback to handle > 1 file and > 5MB files
	const { getRootProps, getInputProps, isDragActive } = useDropzone({
		onDrop,
		onDropRejected,
		maxFiles: 1,
		maxSize: 5 * 1024 * 1024, // 5MB
		accept: {
			"image/*": [".jpeg", ".jpg", ".png"],
		},
	});

	return (
		<Card
			className="relative-boarder-2 border-dashed transition-colors duriation-200 ease-in-out w-full h-64"
			{...getRootProps()}
		>
			<CardContent className="flex flex-col items-center justify-center h-full w-full">
				<input {...getInputProps()} />
				{isDragActive ? (
					<p>Drop the files here ...</p>
				) : (
					<div className="flex flex-col items-center justify-center h-full w-full gap-y-3">
						<p>Drag 'n' drop some files here, or click to select files</p>
						<Button>Select Files</Button>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
