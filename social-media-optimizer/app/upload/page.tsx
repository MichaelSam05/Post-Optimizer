"use client";
import { useState, useCallback, useEffect } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";

type ProcessedImage = {
	platform: string;
	url: string;
};

type FileState = {
	id: string;
	file: File;
	isUploading: boolean;
	isProcessing: boolean;
	processedImages: ProcessedImage[];
	error: boolean;
	s3Key?: string;
};
// Helper type for serialized files (without the File object)
type SerializedFileState = {
	id: string;
	fileName: string;
	fileSize: number;
	fileType: string;
	isUploading: boolean;
	isProcessing: boolean;
	processedImages: ProcessedImage[];
	error: boolean;
	s3Key?: string;
};
export default function UploadPage() {
	const [files, setFiles] = useState<FileState[]>([]);

	// Load files from sessionStorage when component mounts
	useEffect(() => {
		try {
			const savedFiles = sessionStorage.getItem("uploadedFiles");
			if (savedFiles) {
				const parsed: SerializedFileState[] = JSON.parse(savedFiles);

				// Convert serialized files back to FileState objects
				// Note: We can't restore the actual File object, but we can create a placeholder
				const restoredFiles: FileState[] = parsed.map((serialized) => ({
					id: serialized.id,
					// Create a mock File object with the saved metadata
					file: new File([], serialized.fileName, {
						type: serialized.fileType,
					}),
					isUploading: false, // Reset uploading state on refresh
					isProcessing: serialized.isProcessing,
					processedImages: serialized.processedImages,
					error: serialized.error,
					s3Key: serialized.s3Key,
				}));

				setFiles(restoredFiles);
				console.log(
					"Restored uploads from sessionStorage:",
					restoredFiles.length,
				);
			}
		} catch (error) {
			console.error("Failed to load files from sessionStorage:", error);
		}
	}, []); // Empty dependency array = runs once on mount

	// Save files to sessionStorage whenever they change
	useEffect(() => {
		if (files.length > 0) {
			// Convert FileState to serializable format
			const serializableFiles: SerializedFileState[] = files.map((f) => ({
				id: f.id,
				fileName: f.file.name,
				fileSize: f.file.size,
				fileType: f.file.type,
				isUploading: f.isUploading,
				isProcessing: f.isProcessing,
				processedImages: f.processedImages,
				error: f.error,
				s3Key: f.s3Key,
			}));

			sessionStorage.setItem(
				"uploadedFiles",
				JSON.stringify(serializableFiles),
			);
			console.log("Saved uploads to sessionStorage:", files.length);
		} else {
			// Clear sessionStorage when no files
			sessionStorage.removeItem("uploadedFiles");
		}
	}, [files]); // Runs whenever 'files' state changes

	// Optional: Add a function to clear all history
	const clearHistory = useCallback(() => {
		setFiles([]);
		sessionStorage.removeItem("uploadedFiles");
		toast.success("Upload history cleared");
	}, []);

	const uploadFile = async (file: File) => {
		const fileId = uuidv4();

		setFiles((prev) => [
			...prev,
			{
				id: fileId,
				file,
				isUploading: true,
				isProcessing: false,
				processedImages: [],
				error: false,
			},
		]);

		try {
			// 1. Get presigned upload URL
			const res = await fetch("/api/s3-upload", {
				method: "POST",
				body: JSON.stringify({
					filename: file.name,
					fileType: file.type,
				}),
			});

			const { uploadUrl, key } = await res.json();

			// 2. Upload to S3
			await fetch(uploadUrl, {
				method: "PUT",
				body: file,
				headers: { "Content-Type": file.type },
			});

			// 3. Update state: uploaded, now processing
			setFiles((prev) =>
				prev.map((f) =>
					f.id === fileId
						? { ...f, isUploading: false, isProcessing: true, s3Key: key }
						: f,
				),
			);

			toast.success("Upload complete! Processing...");

			// 4. Poll for processed images
			const processedImages = await pollForProcessedImages(key);

			// 5. Generate download URLs
			const downloadUrls = await generateDownloadUrls(processedImages);

			// 6. Update state with download URLs
			setFiles((prev) =>
				prev.map((f) =>
					f.id === fileId
						? { ...f, isProcessing: false, processedImages: downloadUrls }
						: f,
				),
			);

			toast.success("Processing complete!");
		} catch (error) {
			console.error("Upload error:", error);
			toast.error("Upload failed");

			setFiles((prev) =>
				prev.map((f) =>
					f.id === fileId
						? { ...f, isUploading: false, isProcessing: false, error: true }
						: f,
				),
			);
		}
	};

	const pollForProcessedImages = async (
		originalKey: string,
	): Promise<string[]> => {
		const platforms = [
			"instagram-post",
			"instagram-story",
			"X-post",
			"linkedin-post",
			"tiktok",
		];

		const maxAttempts = 60; // 60 attempts × 2 seconds = 120 seconds max
		let attempts = 0;

		while (attempts < maxAttempts) {
			attempts++;

			// Check if all processed images exist
			const res = await fetch("/api/check-processed", {
				method: "POST",
				body: JSON.stringify({
					originalKey,
					platforms,
				}),
			});

			const { allExist, existingKeys } = await res.json();
			console.log(`allExist = ${allExist}:`);
			if (allExist) {
				return existingKeys; // All processed images are ready!
			}

			// Wait 2 seconds before trying again
			await new Promise((resolve) => setTimeout(resolve, 2000));
		}

		throw new Error("Processing timeout - images not ready after 2 Mins");
	};

	const generateDownloadUrls = async (
		keys: string[],
	): Promise<ProcessedImage[]> => {
		const res = await fetch("/api/generate-download-urls", {
			method: "POST",
			body: JSON.stringify({ keys }),
		});

		const { urls } = await res.json();
		return urls; // Array of { platform, url }
	};

	const onDrop = useCallback((acceptedFiles: File[]) => {
		acceptedFiles.forEach(uploadFile);
	}, []);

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
				toast.error("File size exceeds 10MB limit.");
			}
		}
	}, []);

	const { getRootProps, getInputProps, isDragActive } = useDropzone({
		onDrop,
		onDropRejected,
		maxFiles: 1,
		maxSize: 10 * 1024 * 1024, // 10MB
		accept: {
			"image/*": [".jpeg", ".jpg", ".png"],
		},
	});

	return (
		<div className="space-y-6">
			<Card
				className="border-2 border-dashed transition-colors duration-200 w-full h-64"
				{...getRootProps()}
			>
				<CardContent className="flex flex-col items-center justify-center h-full">
					<input {...getInputProps()} />
					{isDragActive ? (
						<p>Drop the files here...</p>
					) : (
						<div className="flex flex-col items-center gap-y-3">
							<p>Drag 'n' drop an image, or click to select</p>
							<Button>Select Files</Button>
						</div>
					)}
				</CardContent>
			</Card>

			{/* Display uploaded files and their processed images */}
			<div className="space-y-4">
				{files.map((f) => (
					<Card key={f.id} className="p-4">
						<div className="space-y-2">
							<p className="font-medium">{f.file.name}</p>

							{f.isUploading && (
								<p className="text-sm text-gray-500">Uploading...</p>
							)}
							{f.isProcessing && (
								<p className="text-sm text-gray-500">Processing images...</p>
							)}
							{f.error && <p className="text-sm text-red-500">Upload failed</p>}

							{f.processedImages.length > 0 && (
								<div className="space-y-2">
									<p className="text-sm font-medium">Download:</p>
									<div className="flex flex-wrap gap-2">
										{f.processedImages.map((img) => (
											<a
												key={img.platform}
												href={img.url}
												download
												className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
											>
												{img.platform}
											</a>
										))}
									</div>
								</div>
							)}
						</div>
					</Card>
				))}
			</div>
		</div>
	);
}
