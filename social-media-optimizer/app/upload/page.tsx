"use client";
import { useState, useCallback, useEffect } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { checkQuotaAndSelectMode } from "@/lambda/platformImageProcessor/lib/quota-check";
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
		let platforms: string[] = [];
		let mode;
		try {
			// getting error fix it
			mode = await checkQuotaAndSelectMode("test-user", "2026-03");
		} catch (error) {
			throw new Error("db error");
		}

		if (mode === "FULL") {
			platforms = [
				"instagram-post",
				"instagram-story",
				"X-post",
				"linkedin-post",
				"tiktok",
			];
		} else if (mode === "REDUCED") {
			platforms = ["instagram-post", "X-post"];
		} else if (mode === "THUMBNAIL") {
			platforms = ["thumbnail"];
		} else {
			throw new Error("Quota exceeded - cannot process image");
		}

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
				return existingKeys;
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
		<div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50">
			<div className="w-full max-w-2xl space-y-6">
				<Card
					className="border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors duration-200 cursor-pointer"
					{...getRootProps()}
				>
					<CardContent className="flex flex-col items-center justify-center h-64">
						<input {...getInputProps()} />
						{isDragActive ? (
							<div className="text-center">
								<p className="text-lg font-medium text-gray-600">
									Drop the file here...
								</p>
							</div>
						) : (
							<div className="flex flex-col items-center gap-y-4">
								<svg
									className="w-12 h-12 text-gray-400"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
									xmlns="http://www.w3.org/2000/svg"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2}
										d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
									/>
								</svg>
								<div className="text-center">
									<p className="text-lg font-medium text-gray-700">
										Drag 'n' drop an image, or click to select
									</p>
									<p className="text-sm text-gray-500 mt-1">
										Supports JPG, PNG (Max 10MB)
									</p>
								</div>
								<Button type="button" variant="default">
									Select Files
								</Button>
							</div>
						)}
					</CardContent>
				</Card>

				{/* Display uploaded files and their processed images */}
				{files.length > 0 && (
					<div className="space-y-4">
						<h2 className="text-lg font-semibold text-gray-900">
							Uploaded Files
						</h2>
						{files.map((f) => (
							<Card key={f.id} className="p-4">
								<div className="space-y-3">
									<div className="flex items-center justify-between">
										<p className="font-medium text-gray-900">{f.file.name}</p>
										<p className="text-sm text-gray-500">
											{(f.file.size / 1024 / 1024).toFixed(2)} MB
										</p>
									</div>

									{f.isUploading && (
										<div className="space-y-1">
											<p className="text-sm text-blue-600">Uploading...</p>
											<div className="w-full bg-gray-200 rounded-full h-2">
												<div className="bg-blue-600 h-2 rounded-full animate-pulse" />
											</div>
										</div>
									)}

									{f.isProcessing && (
										<div className="space-y-1">
											<p className="text-sm text-yellow-600">
												Processing images for social platforms...
											</p>
											<p className="text-xs text-gray-500">
												This may take up to 2 minutes
											</p>
											<div className="w-full bg-gray-200 rounded-full h-2">
												<div className="bg-yellow-600 h-2 rounded-full animate-pulse w-2/3" />
											</div>
										</div>
									)}

									{f.error && (
										<div className="p-3 bg-red-50 border border-red-200 rounded-md">
											<p className="text-sm text-red-600">
												Upload failed. Please try again.
											</p>
										</div>
									)}

									{f.processedImages.length > 0 && (
										<div className="space-y-2 pt-2">
											<p className="text-sm font-medium text-gray-700">
												Download optimized images:
											</p>
											<div className="flex flex-wrap gap-2">
												{f.processedImages.map((img) => (
													<Button
														key={img.platform}
														asChild
														variant="default"
														size="sm"
														className="bg-blue-600 hover:bg-blue-700"
													>
														<a
															href={img.url}
															download
															className="flex items-center gap-2"
														>
															<svg
																className="w-4 h-4"
																fill="none"
																stroke="currentColor"
																viewBox="0 0 24 24"
																xmlns="http://www.w3.org/2000/svg"
															>
																<path
																	strokeLinecap="round"
																	strokeLinejoin="round"
																	strokeWidth={2}
																	d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
																/>
															</svg>
															{img.platform}
														</a>
													</Button>
												))}
											</div>
										</div>
									)}
								</div>
							</Card>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
