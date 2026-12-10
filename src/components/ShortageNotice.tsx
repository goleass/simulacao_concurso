import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
  warnings: string[]
  onStart: () => void
}

export function ShortageNotice({ warnings, onStart }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Aviso</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="list-disc pl-5">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button className="h-12 w-full" onClick={onStart}>
          Começar
        </Button>
      </CardFooter>
    </Card>
  )
}
