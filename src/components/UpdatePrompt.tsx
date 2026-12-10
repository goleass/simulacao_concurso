import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <Card role="status" className="fixed inset-x-4 bottom-20 z-50 shadow-lg">
      <CardHeader>
        <CardTitle>Nova versão disponível</CardTitle>
      </CardHeader>
      <CardFooter className="gap-2">
        <Button className="h-12 flex-1" onClick={() => void updateServiceWorker(true)}>
          Atualizar
        </Button>
        <Button variant="outline" className="h-12 flex-1" onClick={() => setNeedRefresh(false)}>
          Agora não
        </Button>
      </CardFooter>
    </Card>
  )
}
