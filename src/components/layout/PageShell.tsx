import { View, Text, FlatList } from 'react-native'

interface PageShellProps {
  children: React.ReactNode
  aside?: React.ReactNode
  headerAction?: React.ReactNode
}

export function PageShell({ children, aside, headerAction }: PageShellProps) {
  return (
    <View style={{ flex: 1, backgroundColor: '#f4ecd8' }}>
      <View style={{ flexDirection: 'row', padding: 16 }}>
        {aside && <View style={{ width: 200 }}>{aside}</View>}
        <View style={{ flex: 1, padding: 16 }}>{children}</View>
      </View>
    </View>
  )
}

export function JournalNav({ items }: { items: Array<{ label: string; onPress: () => void }> }) {
  return (
    <FlatList
      data={items}
      renderItem={({ item }) => (
        <View style={{ padding: 12, borderBottomWidth: 1, borderColor: '#6b5b5633', borderStyle: 'dashed' }}>
          <Text style={{ fontSize: 16, color: '#3b2f2f' }}>{item.label}</Text>
        </View>
      )}
      keyExtractor={(_, index) => String(index)}
      horizontal
      showsHorizontalScrollIndicator={false}
    />
  )
}
