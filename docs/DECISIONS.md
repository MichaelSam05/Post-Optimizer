# This File Will Detail All Decision Made Throughout Development

// TODO: Finish write cloud services justification
// TODO: Draw cloud diagram showcasing how different services interact (S3->Lambda->SQS->maybe IAM)
// TODO: Report Lambda function evidence in evidence index

# Cloud Services Used And Why

1. S3 Bucket: I want to used two S3 buckets where one will store the original images uploaded by the user

# User Flow

1. User selects image in Next.js UI
2. Next.js uploads image to S3 (originals bucket)
3. S3 triggers Lambda function (automatic event)
4. Lambda downloads image from S3 (originals bucket)
5. Lambda checks quota in DynamoDB
6. Lambda processes image with Sharp (resize to 5 platform sizes)
7. Lambda uploads processed images to S3 (processed bucket)
8. Lambda increments quota counter in DynamoDB
9. Lambda returns success response with S3 URLs
10. Next.js displays download links to user
11. User clicks download → Next.js generates signed URL → user downloads
