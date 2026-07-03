CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"user_id" uuid,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"linked_student_id" uuid,
	"linked_staff_id" uuid,
	"linked_guardian_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parent_student_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"relationship" text DEFAULT 'guardian' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_user_id" text,
	"email" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"is_platform_owner" boolean DEFAULT false NOT NULL,
	"active_school_id" uuid,
	"view_as_role" text,
	"view_as_membership_id" uuid,
	"last_clerk_session_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_user_id_unique" UNIQUE("clerk_user_id"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "billing_banks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"account_title" text,
	"account_number" text,
	"iban" text,
	"branch_code" text,
	"swift_code" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campus_royalty_payment_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"record_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"action" text NOT NULL,
	"actor_name" text,
	"amount" double precision,
	"ref" text,
	"payment_date" date,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campus_royalty_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"month" integer NOT NULL,
	"year" integer NOT NULL,
	"amount_due" double precision DEFAULT 0 NOT NULL,
	"amount_paid" double precision DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"due_date" date,
	"paid_at" timestamp with time zone,
	"notes" text,
	"submitted_ref" text,
	"submitted_date" date,
	"submitted_amount" double precision,
	"submitted_at" timestamp with time zone,
	"rejection_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campus_royalty_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"royalty_type" text DEFAULT 'fixed' NOT NULL,
	"amount" double precision DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'PKR' NOT NULL,
	"due_day_of_month" integer DEFAULT 10 NOT NULL,
	"reminder_days" integer DEFAULT 3 NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campus_royalty_settings_group_id_unique" UNIQUE("group_id")
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"monthly_price" double precision DEFAULT 0 NOT NULL,
	"max_students" integer DEFAULT 0 NOT NULL,
	"max_staff" integer DEFAULT 0 NOT NULL,
	"features" text[] DEFAULT '{}' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "royalty_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"royalty_record_id" uuid,
	"type" text DEFAULT 'reminder' NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "school_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"description" text,
	"head_office_school_id" uuid,
	"contact_person" text,
	"contact_email" text,
	"contact_phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_groups_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"address" text,
	"phone" text,
	"email" text,
	"logo_url" text,
	"admin_email" text,
	"plan_id" uuid,
	"subscription_status" text DEFAULT 'trial' NOT NULL,
	"self_pay_enabled" boolean DEFAULT false NOT NULL,
	"monthly_price" double precision DEFAULT 0 NOT NULL,
	"max_students" integer DEFAULT 500 NOT NULL,
	"max_staff" integer DEFAULT 100 NOT NULL,
	"current_period_end" date,
	"campus_group_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schools_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"start_date" date,
	"end_date" date,
	"status" text DEFAULT 'active' NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_number" text,
	"school_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"due_date" date,
	"amount" double precision NOT NULL,
	"status" text DEFAULT 'unpaid' NOT NULL,
	"method" text,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trial_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_name" text NOT NULL,
	"contact_person" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"city" text,
	"plan_name" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "extra_coaching" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"tutor_name" text,
	"schedule" text,
	"notes" text,
	"fee" numeric(10, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guardian_students" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"guardian_id" uuid NOT NULL,
	"student_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guardians" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text,
	"phone" text,
	"relation" text,
	"cnic" text,
	"address" text,
	"family_number" integer,
	"login_username" text,
	"login_password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text,
	"phone" text,
	"title" text,
	"department" text,
	"employee_id" text,
	"role" text DEFAULT 'teacher' NOT NULL,
	"designation" text,
	"salary" text,
	"status" text DEFAULT 'active' NOT NULL,
	"photo_url" text,
	"cnic_number" text,
	"cnic_expiry" text,
	"father_name" text,
	"mother_name" text,
	"marital_status" text,
	"nationality" text,
	"birth_place" text,
	"religion" text,
	"gender" text,
	"blood_group" text,
	"qualification" text,
	"date_of_birth" text,
	"writing_hand" text,
	"caste" text,
	"disability" text,
	"tags" text,
	"landline_phone" text,
	"mobile_number" text,
	"whatsapp_number" text,
	"current_address" text,
	"permanent_address" text,
	"postal_code" text,
	"emergency_contact_name" text,
	"emergency_contact_phone" text,
	"emergency_contact_mobile" text,
	"emergency_contact_relation" text,
	"emergency_contact_address" text,
	"employment_type" text,
	"payment_method" text,
	"bank_name" text,
	"bank_branch" text,
	"bank_account_number" text,
	"social_security_no" text,
	"eobi_no" text,
	"tax_number" text,
	"active_tax_payer" text,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"login_username" text,
	"login_password" text
);
--> statement-breakpoint
CREATE TABLE "student_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"description" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_promotion_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"promotion_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"from_class_id" uuid NOT NULL,
	"to_class_id" uuid,
	"promotion_status" text DEFAULT 'promoted' NOT NULL,
	"roll_no" text,
	"remarks" text,
	"promoted_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_promotions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"from_academic_year" text NOT NULL,
	"to_academic_year" text NOT NULL,
	"from_class_id" uuid NOT NULL,
	"to_class_id" uuid NOT NULL,
	"notes" text,
	"promoted_by" text,
	"total_students" integer DEFAULT 0 NOT NULL,
	"promoted_count" integer DEFAULT 0 NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text,
	"admission_no" text NOT NULL,
	"class_roll_no" text,
	"class_id" uuid,
	"section_id" uuid,
	"gender" text,
	"date_of_birth" date,
	"guardian_name" text,
	"guardian_phone" text,
	"guardian_email" text,
	"father_cnic" text,
	"status" text DEFAULT 'active' NOT NULL,
	"photo_url" text,
	"login_username" text,
	"login_password" text,
	"enrolled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"withdrawn_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"date" date NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "attendance_student_id_date_unique" UNIQUE("student_id","date")
);
--> statement-breakpoint
CREATE TABLE "classes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"grade_level" text,
	"section" text,
	"class_teacher_id" uuid,
	"incharge_id" uuid,
	"academic_year" text,
	"fee" double precision DEFAULT 0 NOT NULL,
	"exam_marking_system" text DEFAULT 'grade_based',
	"sequence" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"term_id" uuid,
	"subject_id" uuid,
	"class_id" uuid,
	"section_id" uuid,
	"max_marks" double precision DEFAULT 100 NOT NULL,
	"passing_marks" double precision,
	"date" date,
	"category" text DEFAULT 'test' NOT NULL,
	"exam_type" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"venue" text,
	"duration" integer,
	"description" text,
	"start_date" date,
	"end_date" date,
	"result_date" date,
	"final_weightage" double precision,
	"multi_class_ids" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grade_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"label" text NOT NULL,
	"min_percent" double precision NOT NULL,
	"max_percent" double precision NOT NULL,
	"gpa" double precision DEFAULT 0 NOT NULL,
	"description" text,
	"color_hex" text,
	CONSTRAINT "grade_config_school_id_label_unique" UNIQUE("school_id","label")
);
--> statement-breakpoint
CREATE TABLE "grades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"exam_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"subject_id" uuid,
	"marks" double precision,
	"is_absent" boolean DEFAULT false NOT NULL,
	"teacher_remarks" text
);
--> statement-breakpoint
CREATE TABLE "performance_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"test_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"marks" double precision,
	"grade" text,
	"remarks" text,
	"is_absent" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "performance_results_test_id_student_id_unique" UNIQUE("test_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "performance_tests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"test_type" text DEFAULT 'class_test',
	"date" date,
	"class_id" uuid,
	"subject_id" uuid,
	"max_marks" double precision DEFAULT 100 NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"name" text NOT NULL,
	"display_order" double precision DEFAULT 1 NOT NULL,
	"incharge_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"class_id" uuid,
	"passing_percentage" numeric(5, 2),
	"sequence" integer
);
--> statement-breakpoint
CREATE TABLE "terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"academic_year" text,
	"start_date" date,
	"end_date" date,
	"result_date" date,
	"is_current" boolean DEFAULT false NOT NULL,
	"class_id" uuid,
	"passing_percentage" numeric(5, 2),
	"final_weightage" numeric(5, 2),
	"details" text
);
--> statement-breakpoint
CREATE TABLE "timetable_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"is_break" boolean DEFAULT false NOT NULL,
	"sequence" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timetable_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" text DEFAULT 'classroom' NOT NULL,
	"capacity" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timetable_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"subject_id" uuid,
	"teacher_id" uuid,
	"day_of_week" integer NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"room" text,
	"period_id" uuid,
	"room_id" uuid,
	"subject_color" text,
	"notes" text,
	"section_id" uuid
);
--> statement-breakpoint
CREATE TABLE "fee_advance_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"reference_no" text NOT NULL,
	"amount" double precision NOT NULL,
	"adjusted_amount" double precision DEFAULT 0 NOT NULL,
	"method" text DEFAULT 'cash' NOT NULL,
	"description" text,
	"received_by" text,
	"status" text DEFAULT 'available' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"performed_by" text,
	"description" text NOT NULL,
	"meta" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_concessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"invoice_id" uuid,
	"type" text DEFAULT 'fixed' NOT NULL,
	"amount" double precision NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_heads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"fee_type" text DEFAULT 'monthly' NOT NULL,
	"is_refundable" boolean DEFAULT false NOT NULL,
	"is_security" boolean DEFAULT false NOT NULL,
	"tax_applicable" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"fee_structure_id" uuid,
	"fee_head_id" uuid,
	"month" text,
	"description" text NOT NULL,
	"amount" double precision NOT NULL,
	"amount_paid" double precision DEFAULT 0 NOT NULL,
	"fine_amount" double precision DEFAULT 0 NOT NULL,
	"concession_amount" double precision DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'unpaid' NOT NULL,
	"due_date" date,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"invoice_id" uuid NOT NULL,
	"student_id" uuid,
	"amount" double precision NOT NULL,
	"method" text,
	"reference" text,
	"received_by" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"receipt_no" text NOT NULL,
	"invoice_ids" text[] DEFAULT '{}' NOT NULL,
	"total_amount" double precision NOT NULL,
	"method" text DEFAULT 'cash' NOT NULL,
	"received_by" text,
	"notes" text,
	"print_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"invoice_id" uuid,
	"receipt_id" uuid,
	"refund_no" text NOT NULL,
	"amount" double precision NOT NULL,
	"reason" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_structures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"class_id" uuid,
	"term_id" uuid,
	"fee_head_id" uuid,
	"month" text,
	"amount" double precision NOT NULL,
	"due_date" date,
	"late_fine_type" text,
	"late_fine_amount" double precision,
	"late_fine_after_days" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_fee_discounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"fee_head_id" uuid,
	"type" text DEFAULT 'fixed' NOT NULL,
	"amount" double precision NOT NULL,
	"reason" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "announcement_reads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"announcement_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "announcement_reads_unique" UNIQUE("announcement_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"audience" text DEFAULT 'all' NOT NULL,
	"class_id" uuid,
	"author_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"publish_at" timestamp with time zone,
	"send_sms" boolean DEFAULT false NOT NULL,
	"send_email" boolean DEFAULT false NOT NULL,
	"dispatched_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "message_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_message_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"sender_membership_id" uuid,
	"sender_name" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_log_reads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"log_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_log_reads_unique" UNIQUE("log_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "notification_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"announcement_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"channel" text NOT NULL,
	"recipient_name" text NOT NULL,
	"recipient_contact" text NOT NULL,
	"recipient_role" text NOT NULL,
	"status" text DEFAULT 'simulated' NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "thread_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"membership_id" uuid,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "accounting_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"type" text NOT NULL,
	"category" text NOT NULL,
	"description" text,
	"amount" double precision DEFAULT 0 NOT NULL,
	"entry_date" date NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calendar_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text DEFAULT 'general' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"start_time" text,
	"end_time" text,
	"all_day" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"color" text,
	"location" text,
	"notes" text,
	"class_id" uuid,
	"class_name" text,
	"visible_to_teachers" boolean DEFAULT true NOT NULL,
	"visible_to_students" boolean DEFAULT true NOT NULL,
	"visible_to_parents" boolean DEFAULT true NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campus_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"academic_year" text,
	"timezone" text,
	"currency" text DEFAULT 'PKR',
	"motto" text,
	"principal_name" text,
	"working_days" integer DEFAULT 5,
	"session_start_month" integer DEFAULT 4,
	"admission_prefix" text DEFAULT 'ADM',
	"twilio_account_sid" text,
	"twilio_auth_token" text,
	"twilio_from_number" text,
	"resend_api_key" text,
	"resend_from_email" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campus_settings_school_id_unique" UNIQUE("school_id")
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"sender_id" text,
	"sender_name" text NOT NULL,
	"sender_role" text DEFAULT 'admin' NOT NULL,
	"content" text NOT NULL,
	"message_type" text DEFAULT 'text' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"user_role" text DEFAULT 'member' NOT NULL,
	"display_name" text,
	"last_read_at" timestamp with time zone,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"type" text DEFAULT 'group' NOT NULL,
	"name" text,
	"description" text,
	"class_id" uuid,
	"class_name" text,
	"is_read_only" boolean DEFAULT false NOT NULL,
	"allowed_roles" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "date_sheet_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"exam_name" text NOT NULL,
	"exam_id" uuid,
	"class_id" uuid,
	"class_name" text,
	"section_id" uuid,
	"section_name" text,
	"subject_id" uuid,
	"subject_name" text,
	"exam_date" date NOT NULL,
	"start_time" text,
	"end_time" text,
	"duration" integer,
	"venue" text,
	"syllabus" text,
	"notes" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hold_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"hold_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"month" text,
	"type" text DEFAULT 'deduction' NOT NULL,
	"amount" double precision DEFAULT 0 NOT NULL,
	"running_balance" double precision DEFAULT 0 NOT NULL,
	"reference" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"section" text NOT NULL,
	"data" text DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "increment_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"increment_id" uuid,
	"type" text DEFAULT 'approved' NOT NULL,
	"recipient_role" text DEFAULT 'employee' NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"loan_type" text DEFAULT 'loan' NOT NULL,
	"principal_amount" double precision DEFAULT 0 NOT NULL,
	"remaining_balance" double precision DEFAULT 0 NOT NULL,
	"monthly_installment" double precision DEFAULT 0 NOT NULL,
	"start_month" text,
	"purpose" text,
	"status" text DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "module_visibility" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"role" text NOT NULL,
	"module_key" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "module_visibility_school_id_role_module_key_unique" UNIQUE("school_id","role","module_key")
);
--> statement-breakpoint
CREATE TABLE "montessori_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"rating" text DEFAULT 'not_introduced' NOT NULL,
	"term" text,
	"notes" text,
	"assessed_by" uuid,
	"assessed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "montessori_skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"area" text DEFAULT 'general' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payroll_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid,
	"action" text NOT NULL,
	"entity_type" text,
	"entity_id" text,
	"description" text,
	"amount" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payroll_policy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"absent_deduction_enabled" boolean DEFAULT true NOT NULL,
	"absent_deduction_type" text DEFAULT 'per_day_percentage' NOT NULL,
	"absent_deduction_value" double precision DEFAULT 100 NOT NULL,
	"leave_deduction_enabled" boolean DEFAULT true NOT NULL,
	"leave_deduction_type" text DEFAULT 'per_day_percentage' NOT NULL,
	"leave_allowed_monthly" integer DEFAULT 1 NOT NULL,
	"leave_deduction_value" double precision DEFAULT 100 NOT NULL,
	"late_arrival_deduction_enabled" boolean DEFAULT true NOT NULL,
	"late_arrival_deduction_type" text DEFAULT 'per_day_percentage' NOT NULL,
	"late_arrival_allowed_monthly" integer DEFAULT 0 NOT NULL,
	"late_arrival_deduction_value" double precision DEFAULT 33 NOT NULL,
	"short_leave_deduction_enabled" boolean DEFAULT true NOT NULL,
	"short_leave_deduction_type" text DEFAULT 'per_day_percentage' NOT NULL,
	"short_leave_allowed_monthly" integer DEFAULT 0 NOT NULL,
	"short_leave_deduction_value" double precision DEFAULT 50 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payroll_policy_school_id_unique" UNIQUE("school_id")
);
--> statement-breakpoint
CREATE TABLE "payroll_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"month" text NOT NULL,
	"basic_salary" double precision DEFAULT 0 NOT NULL,
	"allowances" double precision DEFAULT 0 NOT NULL,
	"deductions" double precision DEFAULT 0 NOT NULL,
	"net_salary" double precision DEFAULT 0 NOT NULL,
	"gross_salary" double precision DEFAULT 0 NOT NULL,
	"hold_deduction" double precision DEFAULT 0 NOT NULL,
	"loan_deduction" double precision DEFAULT 0 NOT NULL,
	"advance_deduction" double precision DEFAULT 0 NOT NULL,
	"present_days" integer,
	"attendance_days" integer,
	"status" text DEFAULT 'draft' NOT NULL,
	"paid_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"approved_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "performance_permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"view_by_teacher" boolean DEFAULT true NOT NULL,
	"view_by_student" boolean DEFAULT false NOT NULL,
	"view_by_parent" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "performance_permissions_school_id_unique" UNIQUE("school_id")
);
--> statement-breakpoint
CREATE TABLE "performance_remark_configs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"grade" text NOT NULL,
	"mark_from" integer NOT NULL,
	"mark_upto" integer NOT NULL,
	"icon" text DEFAULT '⭐' NOT NULL,
	"remarks_comment" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "salary_increments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"increment_date" date NOT NULL,
	"next_increment_date" date,
	"increment_type" text DEFAULT 'fixed' NOT NULL,
	"previous_salary" double precision DEFAULT 0 NOT NULL,
	"increment_value" double precision DEFAULT 0 NOT NULL,
	"new_salary" double precision DEFAULT 0 NOT NULL,
	"reason" text,
	"approved_by" text,
	"remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "salary_structures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"basic_salary" double precision DEFAULT 0 NOT NULL,
	"house_rent" double precision DEFAULT 0 NOT NULL,
	"medical_allowance" double precision DEFAULT 0 NOT NULL,
	"conveyance_allowance" double precision DEFAULT 0 NOT NULL,
	"special_allowance" double precision DEFAULT 0 NOT NULL,
	"other_allowance" double precision DEFAULT 0 NOT NULL,
	"income_tax" double precision DEFAULT 0 NOT NULL,
	"provident_fund" double precision DEFAULT 0 NOT NULL,
	"eobi_contribution" double precision DEFAULT 0 NOT NULL,
	"other_deduction" double precision DEFAULT 0 NOT NULL,
	"effective_from" date,
	"notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "security_holds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"hold_type" text DEFAULT 'fixed' NOT NULL,
	"fixed_amount" double precision,
	"percentage" double precision,
	"monthly_deduction" double precision DEFAULT 0 NOT NULL,
	"total_accumulated" double precision DEFAULT 0 NOT NULL,
	"total_released" double precision DEFAULT 0 NOT NULL,
	"balance" double precision DEFAULT 0 NOT NULL,
	"start_date" date,
	"notes" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"settlement_date" date,
	"last_working_day" date,
	"pending_salary" double precision DEFAULT 0 NOT NULL,
	"security_hold_balance" double precision DEFAULT 0 NOT NULL,
	"loan_balance" double precision DEFAULT 0 NOT NULL,
	"other_deductions" double precision DEFAULT 0 NOT NULL,
	"gratuity" double precision DEFAULT 0 NOT NULL,
	"net_settlement" double precision DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_backups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"backup_id" text NOT NULL,
	"version_number" text,
	"backup_type" text DEFAULT 'manual' NOT NULL,
	"size" text,
	"status" text DEFAULT 'completed' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_maintenance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"message" text DEFAULT 'EdvixPro is currently being updated. Please try again shortly.' NOT NULL,
	"estimated_completion" text,
	"scheduled_at" timestamp with time zone,
	"enabled_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_update_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"action" text NOT NULL,
	"actor" text,
	"version_from" text,
	"version_to" text,
	"status" text DEFAULT 'completed' NOT NULL,
	"details" text,
	"error_details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_number" text NOT NULL,
	"build_number" text,
	"release_name" text,
	"release_date" date,
	"release_notes" text,
	"features" text,
	"bug_fixes" text,
	"status" text DEFAULT 'previous' NOT NULL,
	"installed_at" timestamp with time zone,
	"installed_by" text,
	"rollback_available" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"job_posting_id" uuid,
	"applicant_name" text NOT NULL,
	"email" text,
	"phone" text,
	"qualification" text,
	"experience" text,
	"cover_letter" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"applied_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "interviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"application_id" uuid,
	"job_posting_id" uuid,
	"applicant_name" text NOT NULL,
	"job_title" text,
	"interview_date" text,
	"interview_time" text,
	"interview_type" text DEFAULT 'in-person' NOT NULL,
	"interviewers" text,
	"venue" text,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"result" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_postings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"title" text NOT NULL,
	"department" text,
	"designation" text,
	"description" text,
	"requirements" text,
	"status" text DEFAULT 'open' NOT NULL,
	"deadline" text,
	"vacancies" integer DEFAULT 1 NOT NULL,
	"employment_type" text,
	"salary_from" text,
	"salary_to" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_academic_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staff_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"degree" text,
	"year" text,
	"roll_no" text,
	"marks" text,
	"institute" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staff_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"date" date NOT NULL,
	"status" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_attendance_staff_id_date_unique" UNIQUE("staff_id","date")
);
--> statement-breakpoint
CREATE TABLE "staff_work_experience" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staff_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"designation" text,
	"from_date" text,
	"to_date" text,
	"institute" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "circular_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"circular_id" uuid,
	"circular_title" text,
	"action" text NOT NULL,
	"performed_by" text,
	"details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "circulars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"reference_no" text NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"language" text DEFAULT 'english' NOT NULL,
	"audience" text DEFAULT 'all' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_ai_generated" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"circular_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"account_name" text NOT NULL,
	"bank_name" text NOT NULL,
	"account_number" text NOT NULL,
	"branch_code" text,
	"coa_account_id" uuid,
	"opening_balance" double precision DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"budget_year" text NOT NULL,
	"account_id" uuid NOT NULL,
	"budget_amount" double precision DEFAULT 0 NOT NULL,
	"period" text DEFAULT 'annual' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coa" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"sub_type" text,
	"parent_id" uuid,
	"normal_balance" text DEFAULT 'debit' NOT NULL,
	"opening_balance" double precision DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "voucher_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"voucher_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"debit" double precision DEFAULT 0 NOT NULL,
	"credit" double precision DEFAULT 0 NOT NULL,
	"narration" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vouchers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"voucher_no" text NOT NULL,
	"voucher_date" date NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"total_debit" double precision DEFAULT 0 NOT NULL,
	"total_credit" double precision DEFAULT 0 NOT NULL,
	"narration" text,
	"reference" text,
	"is_auto_generated" boolean DEFAULT false NOT NULL,
	"source_module" text,
	"source_id" text,
	"posted_at" timestamp with time zone,
	"created_by" text,
	"created_by_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "affiliate_leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"affiliate_id" uuid NOT NULL,
	"school_name" text NOT NULL,
	"contact_person" text,
	"phone" text,
	"email" text,
	"city" text,
	"notes" text,
	"status" text DEFAULT 'New' NOT NULL,
	"school_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "affiliate_payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"affiliate_id" uuid NOT NULL,
	"amount" double precision NOT NULL,
	"method" text,
	"account_details" text,
	"status" text DEFAULT 'requested' NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "affiliates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"cnic" text,
	"referral_code" text NOT NULL,
	"payment_method" text,
	"payment_details" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"level" text DEFAULT 'bronze' NOT NULL,
	"total_referrals" integer DEFAULT 0 NOT NULL,
	"total_conversions" integer DEFAULT 0 NOT NULL,
	"total_earnings" double precision DEFAULT 0 NOT NULL,
	"pending_payouts" double precision DEFAULT 0 NOT NULL,
	"photo_url" text,
	"password_hash" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "affiliates_referral_code_unique" UNIQUE("referral_code")
);
--> statement-breakpoint
CREATE TABLE "commission_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"commission_type" text DEFAULT 'fixed' NOT NULL,
	"amount" double precision DEFAULT 500 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"affiliate_id" uuid NOT NULL,
	"reference_type" text NOT NULL,
	"reference_id" text,
	"reference_label" text,
	"amount" double precision NOT NULL,
	"commission_type" text DEFAULT 'fixed' NOT NULL,
	"rate" double precision,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "marketing_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text DEFAULT 'document' NOT NULL,
	"file_url" text,
	"file_name" text,
	"file_size" integer,
	"mime_type" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "referral_clicks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"affiliate_id" uuid NOT NULL,
	"referral_code" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academic_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"academic_year" text NOT NULL,
	"title" text DEFAULT 'Academic Session' NOT NULL,
	"session_start" date NOT NULL,
	"session_end" date NOT NULL,
	"working_days_per_week" integer DEFAULT 5 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "curriculum_chapters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"curriculum_id" uuid NOT NULL,
	"title" text NOT NULL,
	"title_urdu" text,
	"sequence" integer DEFAULT 1 NOT NULL,
	"description" text,
	"estimated_periods" integer DEFAULT 0 NOT NULL,
	"completed_periods" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "curriculum_maps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"term_id" uuid,
	"academic_year" text NOT NULL,
	"title" text NOT NULL,
	"title_urdu" text,
	"description" text,
	"language" text DEFAULT 'english' NOT NULL,
	"total_periods" integer DEFAULT 0 NOT NULL,
	"completed_periods" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "curriculum_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"curriculum_id" uuid,
	"topic_id" uuid,
	"lesson_plan_id" uuid,
	"title" text NOT NULL,
	"title_urdu" text,
	"type" text DEFAULT 'link' NOT NULL,
	"url" text,
	"description" text,
	"language" text DEFAULT 'english' NOT NULL,
	"tags" text,
	"is_shared_with_students" boolean DEFAULT false NOT NULL,
	"is_shared_with_parents" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "curriculum_subject_teachers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"class_id" uuid,
	"role" text DEFAULT 'subject_teacher' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curriculum_subject_teachers_school_id_subject_id_staff_id_unique" UNIQUE("school_id","subject_id","staff_id")
);
--> statement-breakpoint
CREATE TABLE "curriculum_topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"curriculum_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"title" text NOT NULL,
	"title_urdu" text,
	"sequence" integer DEFAULT 1 NOT NULL,
	"description" text,
	"type" text DEFAULT 'theory' NOT NULL,
	"estimated_periods" integer DEFAULT 1 NOT NULL,
	"learning_outcomes" text,
	"learning_outcomes_urdu" text,
	"resources" text,
	"assessment_type" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lesson_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"curriculum_id" uuid,
	"topic_id" uuid,
	"class_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"teacher_id" uuid NOT NULL,
	"title" text NOT NULL,
	"date" date NOT NULL,
	"start_time" text,
	"end_time" text,
	"duration" integer,
	"objectives" text,
	"objectives_urdu" text,
	"previous_knowledge" text,
	"activities" text,
	"materials" text,
	"assessment" text,
	"homework" text,
	"differentiation_notes" text,
	"notes" text,
	"language" text DEFAULT 'english' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp with time zone,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"rejected_by" uuid,
	"rejected_at" timestamp with time zone,
	"reviewer_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_vacations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"title" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topic_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"topic_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"teacher_id" uuid,
	"completed_date" date,
	"periods_used" integer DEFAULT 1 NOT NULL,
	"remarks" text,
	"student_performance_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topic_progress_topic_id_class_id_unique" UNIQUE("topic_id","class_id")
);
--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"user_id" text,
	"user_name" text,
	"user_email" text,
	"action" text NOT NULL,
	"module" text,
	"details" text,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "custom_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"color" text DEFAULT '#6366f1',
	"is_system" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"module" text NOT NULL,
	"can_view" boolean DEFAULT false,
	"can_create" boolean DEFAULT false,
	"can_edit" boolean DEFAULT false,
	"can_delete" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "ptm_attendees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meeting_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"relationship" text DEFAULT 'guardian' NOT NULL,
	"attended" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ptm_meetings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"slot_id" uuid,
	"school_id" uuid NOT NULL,
	"student_id" uuid,
	"staff_id" uuid,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"parent_attended" text DEFAULT 'unknown' NOT NULL,
	"teacher_attended" text DEFAULT 'unknown' NOT NULL,
	"scheduled_time" text,
	"meeting_notes" text,
	"discussion_points" text,
	"teacher_feedback" text,
	"parent_feedback" text,
	"action_items" text,
	"improvement_plan" text,
	"follow_up_required" boolean DEFAULT false NOT NULL,
	"follow_up_date" date,
	"follow_up_notes" text,
	"ai_agenda" text,
	"ai_remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ptm_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"title" text NOT NULL,
	"ptm_type" text DEFAULT 'individual_single' NOT NULL,
	"date" date NOT NULL,
	"venue" text,
	"online_link" text,
	"description" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"class_id" uuid,
	"slot_duration" integer DEFAULT 15 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ptm_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"status" text DEFAULT 'available' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "front_desk_complaint_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"complaint_id" uuid NOT NULL,
	"action" text DEFAULT 'note' NOT NULL,
	"previous_status" text,
	"new_status" text,
	"note" text,
	"performed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "front_desk_complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"complaint_number" text,
	"complainant_name" text NOT NULL,
	"complainant_type" text DEFAULT 'parent' NOT NULL,
	"mobile_number" text,
	"category" text DEFAULT 'other' NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"complaint_details" text,
	"assigned_to" text,
	"complaint_date" date NOT NULL,
	"resolution_date" date,
	"status" text DEFAULT 'open' NOT NULL,
	"remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "front_desk_inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"student_name" text NOT NULL,
	"father_name" text,
	"mobile_number" text,
	"whatsapp_number" text,
	"email" text,
	"address" text,
	"interested_class" text,
	"previous_school" text,
	"inquiry_date" date NOT NULL,
	"inquiry_source" text,
	"follow_up_date" date,
	"counselor_assigned" text,
	"status" text DEFAULT 'new' NOT NULL,
	"remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "front_desk_visitors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"visitor_name" text NOT NULL,
	"father_name" text,
	"cnic" text,
	"mobile_number" text,
	"email" text,
	"address" text,
	"visit_date" date NOT NULL,
	"purpose_of_visit" text,
	"person_to_meet" text,
	"vehicle_number" text,
	"photo_url" text,
	"check_in_time" text,
	"check_out_time" text,
	"status" text DEFAULT 'checked_in' NOT NULL,
	"remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gate_passes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"pass_number" text,
	"student_name" text NOT NULL,
	"admission_no" text,
	"class_section" text,
	"guardian_name" text,
	"pass_type" text DEFAULT 'student_early_leave' NOT NULL,
	"reason" text,
	"departure_time" text,
	"expected_return_time" text,
	"remarks" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"approved_by" text,
	"security_officer" text,
	"exit_time" text,
	"return_time" text,
	"pass_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_assessment_criteria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"cycle_id" uuid NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"weightage" integer DEFAULT 10 NOT NULL,
	"max_score" integer DEFAULT 10 NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_assessment_cycles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" text DEFAULT 'annual' NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_assessment_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assessment_id" uuid NOT NULL,
	"criterion_id" uuid NOT NULL,
	"score" double precision DEFAULT 0 NOT NULL,
	"remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"cycle_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"assessor_type" text DEFAULT 'principal' NOT NULL,
	"assessor_id" uuid,
	"status" text DEFAULT 'pending' NOT NULL,
	"overall_score" double precision,
	"overall_grade" text,
	"overall_percent" double precision,
	"ai_remarks" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_cert_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"cert_title" text DEFAULT 'Certificate of Excellence' NOT NULL,
	"cert_body" text DEFAULT 'This is to proudly certify that' NOT NULL,
	"signer_name" text DEFAULT '' NOT NULL,
	"signer_designation" text DEFAULT 'Principal' NOT NULL,
	"background_image_base64" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_cert_settings_school_id_unique" UNIQUE("school_id")
);
--> statement-breakpoint
CREATE TABLE "compliance_issues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"module" text NOT NULL,
	"category" text NOT NULL,
	"severity" text DEFAULT 'warning' NOT NULL,
	"description" text NOT NULL,
	"affected_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"assigned_to" text,
	"assigned_name" text,
	"assigned_at" timestamp with time zone,
	"due_date" date,
	"resolved_at" timestamp with time zone,
	"resolved_by" text,
	"resolved_note" text,
	"last_scanned_at" timestamp with time zone DEFAULT now(),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "compliance_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"thresholds" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ignored_checks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "compliance_settings_school_id_unique" UNIQUE("school_id")
);
--> statement-breakpoint
CREATE TABLE "issue_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"author_id" text,
	"author_name" text,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "staff_school_employee_id_unique" ON "staff" USING btree ("school_id",lower(trim("employee_id"))) WHERE "staff"."employee_id" IS NOT NULL AND trim("staff"."employee_id") <> '';