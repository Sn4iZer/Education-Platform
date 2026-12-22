export function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </header>
  );
}
